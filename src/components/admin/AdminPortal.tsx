'use client';

import { useState } from 'react';
import {
  BarChart3,
  Boxes,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  PackageCheck,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { AdminAppointmentsPanel, AdminOrdersPanel, AdminPatientsPanel } from './AdminOperations';
import { AdminInventoryPanel, AdminOverviewPanel } from './AdminOverviewAndInventory';
import { AdminPosPanel, AdminReportsPanel, AdminSettingsPanel } from './AdminPosReportsSettings';

type AdminTab =
  | 'overview'
  | 'inventory'
  | 'orders'
  | 'appointments'
  | 'patients'
  | 'pos'
  | 'reports'
  | 'settings';

export function AdminPortal() {
  const { user, setAuthModalOpen, setRoute } = useClinic();
  const [tab, setTab] = useState<AdminTab>('overview');

  if (!user || (user.role !== 'admin' && user.role !== 'staff')) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">Clinic &amp; Pharmacy Portal</h1>
          <p className="text-sm text-slate-600">
            Access restricted to authorized Doctor/Admin and Pharmacist/Staff accounts. Switch roles
            or sign in to continue.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
            >
              Sign In / Switch Role
            </button>
            <button
              type="button"
              onClick={() => setRoute('home')}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Back Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isDoctorAdmin = user.role === 'admin';

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly?: boolean;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'orders', label: 'Orders & Rx', icon: PackageCheck },
    { id: 'appointments', label: 'Appointments', icon: CalendarDays },
    { id: 'patients', label: 'Patients', icon: Users, adminOnly: true },
    { id: 'pos', label: 'Billing / POS', icon: CreditCard },
    { id: 'reports', label: 'Reports', icon: BarChart3, adminOnly: true },
    { id: 'settings', label: 'Settings', icon: Settings, adminOnly: true },
  ];

  const allowedNav = navItems.filter((item) => !item.adminOnly || isDoctorAdmin);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-200 no-print">
        <div>
          <p className="text-xs font-medium text-teal-700">
            Clinic Operations / {allowedNav.find((n) => n.id === tab)?.label}
          </p>
          <h1 className="text-2xl font-bold text-slate-900">
            {isDoctorAdmin ? 'Doctor Admin Console' : 'Pharmacist Operations'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Role: {user.role} (Switch)
          </button>
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Public Site
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 no-print">
          <nav
            aria-label="Admin Navigation"
            className="bg-white border border-slate-200 rounded-2xl p-2 flex lg:flex-col gap-1 overflow-x-auto"
          >
            {allowedNav.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Admin Content */}
        <div className="lg:col-span-9 min-w-0">
          {tab === 'overview' && <AdminOverviewPanel onNavigateTab={(t) => setTab(t)} />}
          {tab === 'inventory' && <AdminInventoryPanel />}
          {tab === 'orders' && <AdminOrdersPanel />}
          {tab === 'appointments' && <AdminAppointmentsPanel />}
          {tab === 'patients' && isDoctorAdmin && <AdminPatientsPanel />}
          {tab === 'pos' && <AdminPosPanel />}
          {tab === 'reports' && isDoctorAdmin && <AdminReportsPanel />}
          {tab === 'settings' && isDoctorAdmin && <AdminSettingsPanel />}
        </div>
      </div>
    </div>
  );
}
