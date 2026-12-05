'use client';

import { AdminPortal } from '../components/admin/AdminPortal';
import { AuthModal } from '../components/AuthModal';
import { HealthBlogView, LegalPolicyView } from '../components/BlogAndLegalViews';
import { BookingView } from '../components/BookingView';
import { CartCheckoutDrawer } from '../components/CartCheckoutDrawer';
import { DoctorProfileView, ServicesCatalogView } from '../components/DoctorServicesView';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { MedicineStoreView } from '../components/MedicineStoreView';
import { Navbar } from '../components/Navbar';
import { PatientAccountView } from '../components/PatientAccountView';
import { PublicHome } from '../components/PublicHome';
import { ClinicProvider, useClinic } from '../context/ClinicContext';

function AppShell() {
  const { route, toastMessage } = useClinic();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <main className="flex-1">
        {route === 'home' && <PublicHome />}
        {route === 'store' && <MedicineStoreView />}
        {route === 'services' && <ServicesCatalogView />}
        {route === 'doctor' && <DoctorProfileView />}
        {route === 'booking' && <BookingView />}
        {route === 'blog' && <HealthBlogView />}
        {route === 'contact' && <PublicHome />}
        {route === 'account' && <PatientAccountView />}
        {route === 'admin' && <AdminPortal />}
        {route === 'privacy' && <LegalPolicyView policy="privacy" />}
        {route === 'terms' && <LegalPolicyView policy="terms" />}
        {route === 'refund' && <LegalPolicyView policy="refund" />}
      </main>
      <CartCheckoutDrawer />
      <AuthModal />
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <ErrorBoundary>
      <ClinicProvider>
        <AppShell />
      </ClinicProvider>
    </ErrorBoundary>
  );
}
