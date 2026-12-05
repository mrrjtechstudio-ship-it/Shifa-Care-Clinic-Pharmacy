'use client';

import { useState } from 'react';
import {
  CalendarCheck,
  Home,
  LayoutDashboard,
  MessageCircle,
  Pill,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { t } from '../i18n/translations';

export function Navbar() {
  const {
    language,
    route,
    setRoute,
    cart,
    setCartOpen,
    user,
    settings,
  } = useClinic();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const brandLabel = language === 'bn' ? t('bn', 'brandShort') : t('en', 'brandShort');
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
    'Hello Shifa Care Clinic & Pharmacy, I would like assistance.'
  )}`;

  const navItems: { id: 'home' | 'store' | 'services' | 'doctor' | 'account'; label: string }[] = [
    { id: 'home', label: t(language, 'navHome') },
    { id: 'store', label: t(language, 'navStore') },
    { id: 'services', label: t(language, 'navServices') },
    { id: 'doctor', label: t(language, 'navDoctor') },
    { id: 'account', label: t(language, 'navAccount') },
  ];

  const handleNav = (id: typeof route) => {
    setRoute(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title (single line wordmark) */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="text-lg font-bold tracking-tight text-teal-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-600 rounded"
          >
            {brandLabel}
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-teal-700 border-teal-600'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('booking')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'bookCheckup')}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Open menu"
              className="sm:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-sm font-medium text-slate-700 rounded-xl border border-slate-200 px-3"
            >
              Menu
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('blog')}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t(language, 'navBlog')}
            </button>
            <button
              type="button"
              onClick={() => handleNav('contact')}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t(language, 'contactUs')}
            </button>
            {(user?.role === 'admin' || user?.role === 'staff') && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-teal-700 bg-teal-50"
              >
                {t(language, 'navAdmin')}
              </button>
            )}
          </div>
        )}
      </header>

      {/* Mobile Bottom Thumb Navigation Bar (<15% viewport height) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-16"
      >
        <button
          type="button"
          onClick={() => handleNav('home')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            route === 'home' ? 'text-teal-700' : 'text-slate-500'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="mt-0.5">{t(language, 'navHome')}</span>
        </button>
        <button
          type="button"
          onClick={() => handleNav('store')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            route === 'store' ? 'text-teal-700' : 'text-slate-500'
          }`}
        >
          <Pill className="w-5 h-5" />
          <span className="mt-0.5">{t(language, 'navStore')}</span>
        </button>
        <button
          type="button"
          onClick={() => handleNav('booking')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            route === 'booking' ? 'text-teal-700' : 'text-slate-500'
          }`}
        >
          <CalendarCheck className="w-5 h-5" />
          <span className="mt-0.5">Book</span>
        </button>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="flex flex-col items-center justify-center text-[11px] font-medium text-slate-600 relative"
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="mt-0.5 tabular-nums">Cart ({cartCount})</span>
        </button>
        <button
          type="button"
          onClick={() =>
            handleNav(user?.role === 'admin' || user?.role === 'staff' ? 'admin' : 'account')
          }
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            route === 'account' || route === 'admin' ? 'text-teal-700' : 'text-slate-500'
          }`}
        >
          {user?.role === 'admin' || user?.role === 'staff' ? (
            <LayoutDashboard className="w-5 h-5" />
          ) : (
            <User className="w-5 h-5" />
          )}
          <span className="mt-0.5">
            {user?.role === 'admin' || user?.role === 'staff' ? 'Portal' : 'Account'}
          </span>
        </button>
      </nav>

      {/* WhatsApp Direct Chat Action (Public site only) */}
      {route !== 'admin' && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="no-print fixed right-4 bottom-20 md:bottom-6 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium shadow-md hover:bg-emerald-700 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="hidden sm:inline whitespace-nowrap">WhatsApp Clinic</span>
        </a>
      )}
    </>
  );
}
