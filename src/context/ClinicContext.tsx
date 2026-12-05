'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_CLINIC_SETTINGS,
  SEED_BLOG_POSTS,
  SEED_MEDICINES,
  SEED_SERVICES,
} from '../data/seedData';
import type {
  Appointment,
  AppointmentStatus,
  AppUser,
  BlogPost,
  CartItem,
  ClinicService,
  ClinicSettings,
  Language,
  Medicine,
  NotificationHookEvent,
  Order,
  OrderStatus,
  PatientClinicalNote,
  PosSale,
  Prescription,
  RxReviewStatus,
  SavedAddress,
  StaffAccount,
} from '../types/clinic';

export type ActiveRoute =
  | 'home'
  | 'store'
  | 'services'
  | 'doctor'
  | 'booking'
  | 'blog'
  | 'contact'
  | 'account'
  | 'admin'
  | 'privacy'
  | 'terms'
  | 'refund';

export interface BookedSlotItem {
  date: string;
  timeSlot: string;
}

interface ClinicContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  route: ActiveRoute;
  setRoute: (route: ActiveRoute) => void;
  preselectedServiceId: string | null;
  setPreselectedServiceId: (id: string | null) => void;
  selectedMedicine: Medicine | null;
  setSelectedMedicine: (med: Medicine | null) => void;
  user: AppUser | null;
  authReady: boolean;
  adminConfigured: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerPatient: (input: {
    displayName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  setupFirstAdmin: (input: {
    displayName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  signOutAll: () => Promise<void>;
  settings: ClinicSettings;
  updateSettings: (next: Partial<ClinicSettings>) => Promise<void>;
  medicines: Medicine[];
  saveMedicine: (med: Medicine, isNew?: boolean) => Promise<void>;
  deleteMedicine: (id: string) => Promise<void>;
  importMedicinesBulk: (items: Partial<Medicine>[]) => Promise<number>;
  services: ClinicService[];
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (med: Medicine, qty?: number) => void;
  updateCartQty: (medicineId: string, qty: number) => void;
  removeFromCart: (medicineId: string) => void;
  clearCart: () => void;
  orders: Order[];
  placeOrder: (
    order: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>
  ) => Promise<Order>;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    rxStatus?: RxReviewStatus
  ) => Promise<void>;
  prescriptions: Prescription[];
  submitPrescription: (
    rx: Omit<Prescription, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<Prescription>;
  reviewPrescription: (
    rxId: string,
    status: 'approved' | 'rejected',
    reviewNote: string
  ) => Promise<void>;
  appointments: Appointment[];
  bookedSlots: BookedSlotItem[];
  bookAppointment: (
    appt: Omit<Appointment, 'id' | 'bookingCode' | 'createdAt' | 'updatedAt' | 'status'>
  ) => Promise<Appointment>;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => Promise<void>;
  rescheduleAppointment: (id: string, date: string, timeSlot: string) => Promise<void>;
  patientNotes: PatientClinicalNote[];
  addPatientNote: (
    note: Omit<PatientClinicalNote, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  posSales: PosSale[];
  createPosSale: (sale: Omit<PosSale, 'id' | 'receiptNumber' | 'createdAt'>) => Promise<PosSale>;
  addresses: SavedAddress[];
  saveAddress: (addr: Omit<SavedAddress, 'id'>) => Promise<void>;
  deleteAddress: (id: string) => Promise<void>;
  staffAccounts: StaffAccount[];
  saveStaffAccount: (staff: StaffAccount & { password?: string }) => Promise<void>;
  blogPosts: BlogPost[];
  notifications: NotificationHookEvent[];
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const ClinicContext = createContext<ClinicContextValue | null>(null);
const CART_STORAGE_KEY = 'shifa_care_cart_v1';

export function ClinicProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');
  const [route, setRoute] = useState<ActiveRoute>('home');
  const [preselectedServiceId, setPreselectedServiceId] = useState<string | null>(null);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);

  // Auth token kept strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [settings, setSettings] = useState<ClinicSettings>(INITIAL_CLINIC_SETTINGS);
  const [medicines, setMedicines] = useState<Medicine[]>(SEED_MEDICINES);
  const [services, setServices] = useState<ClinicService[]>(SEED_SERVICES);
  const [bookedSlots, setBookedSlots] = useState<BookedSlotItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patientNotes, setPatientNotes] = useState<PatientClinicalNote[]>([]);
  const [posSales, setPosSales] = useState<PosSale[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>([]);
  const [blogPosts] = useState<BlogPost[]>(SEED_BLOG_POSTS);
  const [notifications, setNotifications] = useState<NotificationHookEvent[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  // Hydrate public shopping cart from browser storage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}, overrideToken?: string | null): Promise<T> => {
      const token = overrideToken !== undefined ? overrideToken : authToken;
      const headers = new Headers(options.headers);
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [authToken]
  );

  const refreshCatalog = useCallback(
    async (tokenOverride?: string | null) => {
      const data = await apiFetch<{
        medicines: Medicine[];
        services: ClinicService[];
        settings: ClinicSettings;
        bookedSlots: BookedSlotItem[];
        adminConfigured: boolean;
      }>('/api/catalog', {}, tokenOverride);
      setMedicines(data.medicines);
      setServices(data.services);
      setSettings(data.settings);
      setBookedSlots(data.bookedSlots || []);
      setAdminConfigured(Boolean(data.adminConfigured));
    },
    [apiFetch]
  );

  const hydrateAuthenticatedData = useCallback(
    async (activeUser: AppUser, token: string) => {
      try {
        await refreshCatalog(token);
        const [meData, ordersData, apptsData, rxData] = await Promise.all([
          apiFetch<{ addresses: SavedAddress[] }>('/api/auth/me', {}, token),
          apiFetch<{ orders: Order[] }>('/api/orders', {}, token),
          apiFetch<{ appointments: Appointment[] }>('/api/appointments', {}, token),
          apiFetch<{ prescriptions: Prescription[] }>('/api/prescriptions', {}, token),
        ]);
        setAddresses(meData.addresses || []);
        setOrders(ordersData.orders || []);
        setAppointments(apptsData.appointments || []);
        setPrescriptions(rxData.prescriptions || []);

        if (activeUser.role === 'staff' || activeUser.role === 'admin') {
          const [posData, notifData] = await Promise.all([
            apiFetch<{ posSales: PosSale[] }>('/api/pos', {}, token),
            apiFetch<{ notifications: NotificationHookEvent[] }>('/api/notifications', {}, token),
          ]);
          setPosSales(posData.posSales || []);
          setNotifications(notifData.notifications || []);
        } else {
          setPosSales([]);
          setNotifications([]);
        }

        if (activeUser.role === 'admin') {
          const [notesData, staffData] = await Promise.all([
            apiFetch<{ notes: PatientClinicalNote[] }>('/api/patients/notes', {}, token),
            apiFetch<{ staff: StaffAccount[] }>('/api/admin/staff', {}, token),
          ]);
          setPatientNotes(notesData.notes || []);
          setStaffAccounts(staffData.staff || []);
        } else {
          setPatientNotes([]);
          setStaffAccounts([]);
        }
      } catch (err) {
        console.error('Failed to hydrate role data:', err);
      }
    },
    [apiFetch, refreshCatalog]
  );

  // Initial public catalog load
  useEffect(() => {
    refreshCatalog(null)
      .catch((err) => console.error('Initial catalog fetch failed:', err))
      .finally(() => setAuthReady(true));
  }, [refreshCatalog]);

  const toggleLanguage = () => setLanguage((prev) => (prev === 'en' ? 'bn' : 'en'));

  const loginWithEmail = async (email: string, password: string) => {
    const data = await apiFetch<{ user: AppUser; token: string }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      null
    );
    setAuthToken(data.token);
    setUser(data.user);
    setAuthModalOpen(false);
    await hydrateAuthenticatedData(data.user, data.token);
    if (data.user.role === 'admin' || data.user.role === 'staff') {
      setRoute('admin');
    }
    showToast(`Signed in as ${data.user.displayName}`);
  };

  const registerPatient = async (input: {
    displayName: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    const data = await apiFetch<{ user: AppUser; token: string }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      null
    );
    setAuthToken(data.token);
    setUser(data.user);
    setAuthModalOpen(false);
    await hydrateAuthenticatedData(data.user, data.token);
    showToast('Patient account created and signed in');
  };

  const setupFirstAdmin = async (input: {
    displayName: string;
    email: string;
    password: string;
  }) => {
    const data = await apiFetch<{ user: AppUser; token: string }>(
      '/api/auth/setup-admin',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      null
    );
    setAdminConfigured(true);
    setAuthToken(data.token);
    setUser(data.user);
    setAuthModalOpen(false);
    await hydrateAuthenticatedData(data.user, data.token);
    setRoute('admin');
    showToast('Doctor Admin account initialized');
  };

  const signOutAll = async () => {
    setAuthToken(null);
    setUser(null);
    setOrders([]);
    setAppointments([]);
    setPrescriptions([]);
    setAddresses([]);
    setPatientNotes([]);
    setPosSales([]);
    setStaffAccounts([]);
    setNotifications([]);
    await refreshCatalog(null);
    setRoute('home');
    showToast('Signed out');
  };

  const updateSettings = async (next: Partial<ClinicSettings>) => {
    const data = await apiFetch<{ settings: ClinicSettings }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(next),
    });
    setSettings(data.settings);
    showToast('Clinic settings saved');
  };

  const saveMedicine = async (med: Medicine, isNew = false) => {
    const data = await apiFetch<{ medicine: Medicine }>('/api/medicines', {
      method: 'POST',
      body: JSON.stringify(med),
    });
    setMedicines((prev) => {
      const exists = prev.some((m) => m.id === data.medicine.id);
      return exists
        ? prev.map((m) => (m.id === data.medicine.id ? data.medicine : m))
        : [data.medicine, ...prev];
    });
    showToast(isNew ? `Added ${data.medicine.name}` : `Updated ${data.medicine.name}`);
  };

  const deleteMedicine = async (id: string) => {
    await apiFetch(`/api/medicines/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setMedicines((prev) => prev.filter((m) => m.id !== id));
    showToast('Medicine removed from inventory');
  };

  const importMedicinesBulk = async (items: Partial<Medicine>[]) => {
    let imported = 0;
    for (const raw of items) {
      if (!raw.name) continue;
      const med: Medicine = {
        id: `med-${Date.now()}-${imported}`,
        name: raw.name,
        genericName: raw.genericName || 'Generic Formulation',
        brand: raw.brand || 'Standard Pharma',
        category: raw.category || 'Tablets',
        dosageInfo: raw.dosageInfo || 'Use as directed by physician.',
        price: Number(raw.price) || 50,
        costPrice: Number(raw.costPrice) || 35,
        stockQty: Number(raw.stockQty) || 25,
        batchNumber: raw.batchNumber || `IM-${imported + 100}`,
        expiryDate: raw.expiryDate || '2028-06-30',
        imageUrl: '/images/medicine_tablets_pack_1796478889646.jpg',
        rxRequired: Boolean(raw.rxRequired),
        barcode: raw.barcode || `89411${Date.now().toString().slice(-8)}`,
        lowStockThreshold: 10,
        active: true,
      };
      await saveMedicine(med, true);
      imported++;
    }
    showToast(`Imported ${imported} medicines via CSV`);
    return imported;
  };

  const addToCart = (med: Medicine, qty = 1) => {
    if (med.stockQty <= 0) {
      showToast('This medicine is currently out of stock.');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.medicineId === med.id);
      if (existing) {
        return prev.map((i) =>
          i.medicineId === med.id
            ? { ...i, qty: Math.min(med.stockQty, i.qty + qty) }
            : i
        );
      }
      return [
        ...prev,
        {
          medicineId: med.id,
          name: med.name,
          genericName: med.genericName,
          brand: med.brand,
          price: med.price,
          qty: Math.min(med.stockQty, qty),
          rxRequired: med.rxRequired,
          imageUrl: med.imageUrl,
          stockQty: med.stockQty,
        },
      ];
    });
    showToast(`Added ${med.name} to cart`);
  };

  const updateCartQty = (medicineId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(medicineId);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.medicineId === medicineId ? { ...i, qty: Math.min(i.stockQty, qty) } : i
      )
    );
  };

  const removeFromCart = (medicineId: string) => {
    setCart((prev) => prev.filter((i) => i.medicineId !== medicineId));
  };

  const clearCart = () => setCart([]);

  const submitPrescription = async (
    rxInput: Omit<Prescription, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Prescription> => {
    const data = await apiFetch<{ prescription: Prescription }>('/api/prescriptions', {
      method: 'POST',
      body: JSON.stringify(rxInput),
    });
    setPrescriptions((prev) => [data.prescription, ...prev]);
    showToast('Prescription uploaded for pharmacist review');
    return data.prescription;
  };

  const reviewPrescription = async (
    rxId: string,
    status: 'approved' | 'rejected',
    reviewNote: string
  ) => {
    const data = await apiFetch<{ prescription: Prescription }>(
      `/api/prescriptions/${encodeURIComponent(rxId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewNote }),
      }
    );
    setPrescriptions((prev) => prev.map((p) => (p.id === rxId ? data.prescription : p)));
    setOrders((prev) =>
      prev.map((o) =>
        o.prescriptionId === rxId
          ? { ...o, rxStatus: status === 'approved' ? 'approved' : 'rejected' }
          : o
      )
    );
    showToast(`Prescription ${status}`);
  };

  const placeOrder = async (
    input: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>
  ): Promise<Order> => {
    const data = await apiFetch<{ order: Order; notification?: NotificationHookEvent }>(
      '/api/orders',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    setOrders((prev) => [data.order, ...prev]);
    if (data.notification) {
      setNotifications((prev) => [data.notification!, ...prev]);
    }
    setCart([]);
    await refreshCatalog();
    showToast(`Order ${data.order.orderNumber} placed`);
    return data.order;
  };

  const updateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    rxStatus?: RxReviewStatus
  ) => {
    const data = await apiFetch<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, rxStatus }),
    });
    setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    if (status === 'cancelled') {
      await refreshCatalog();
    }
    showToast(`Order updated to ${status.replace(/_/g, ' ')}`);
  };

  const bookAppointment = async (
    input: Omit<Appointment, 'id' | 'bookingCode' | 'createdAt' | 'updatedAt' | 'status'>
  ): Promise<Appointment> => {
    const data = await apiFetch<{ appointment: Appointment; notification?: NotificationHookEvent }>(
      '/api/appointments',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    setAppointments((prev) => [data.appointment, ...prev]);
    setBookedSlots((prev) => [
      ...prev,
      { date: data.appointment.date, timeSlot: data.appointment.timeSlot },
    ]);
    if (data.notification) {
      setNotifications((prev) => [data.notification!, ...prev]);
    }
    showToast(`Appointment ${data.appointment.bookingCode} requested`);
    return data.appointment;
  };

  const updateAppointmentStatus = async (id: string, status: AppointmentStatus) => {
    const data = await apiFetch<{
      appointment: Appointment;
      notification?: NotificationHookEvent | null;
    }>(`/api/appointments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setAppointments((prev) => prev.map((a) => (a.id === id ? data.appointment : a)));
    if (data.notification) {
      setNotifications((prev) => [data.notification!, ...prev]);
    }
    await refreshCatalog();
    showToast(`Appointment marked ${status}`);
  };

  const rescheduleAppointment = async (id: string, date: string, timeSlot: string) => {
    const data = await apiFetch<{ appointment: Appointment }>(
      `/api/appointments/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ date, timeSlot }),
      }
    );
    setAppointments((prev) => prev.map((a) => (a.id === id ? data.appointment : a)));
    await refreshCatalog();
    showToast(`Rescheduled to ${date} at ${timeSlot}`);
  };

  const addPatientNote = async (
    input: Omit<PatientClinicalNote, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    const data = await apiFetch<{ note: PatientClinicalNote }>('/api/patients/notes', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setPatientNotes((prev) => [data.note, ...prev]);
    showToast('Private clinical visit note saved');
  };

  const createPosSale = async (
    input: Omit<PosSale, 'id' | 'receiptNumber' | 'createdAt'>
  ): Promise<PosSale> => {
    const data = await apiFetch<{ sale: PosSale }>('/api/pos', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setPosSales((prev) => [data.sale, ...prev]);
    await refreshCatalog();
    showToast(`POS Receipt ${data.sale.receiptNumber} recorded`);
    return data.sale;
  };

  const saveAddress = async (input: Omit<SavedAddress, 'id'>) => {
    const data = await apiFetch<{ address: SavedAddress }>('/api/addresses', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setAddresses((prev) => {
      const reset = data.address.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev;
      return [...reset, data.address];
    });
    showToast('Address saved');
  };

  const deleteAddress = async (id: string) => {
    await apiFetch(`/api/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast('Address removed');
  };

  const saveStaffAccount = async (staff: StaffAccount & { password?: string }) => {
    const data = await apiFetch<{ member: StaffAccount }>('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify(staff),
    });
    setStaffAccounts((prev) => {
      const exists = prev.some((s) => s.uid === data.member.uid);
      return exists
        ? prev.map((s) => (s.uid === data.member.uid ? data.member : s))
        : [...prev, data.member];
    });
    showToast(`Saved permissions for ${data.member.name}`);
  };

  return (
    <ClinicContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        route,
        setRoute,
        preselectedServiceId,
        setPreselectedServiceId,
        selectedMedicine,
        setSelectedMedicine,
        user,
        authReady,
        adminConfigured,
        authModalOpen,
        setAuthModalOpen,
        loginWithEmail,
        registerPatient,
        setupFirstAdmin,
        signOutAll,
        settings,
        updateSettings,
        medicines,
        saveMedicine,
        deleteMedicine,
        importMedicinesBulk,
        services,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        orders,
        placeOrder,
        updateOrderStatus,
        prescriptions,
        submitPrescription,
        reviewPrescription,
        appointments,
        bookedSlots,
        bookAppointment,
        updateAppointmentStatus,
        rescheduleAppointment,
        patientNotes,
        addPatientNote,
        posSales,
        createPosSale,
        addresses,
        saveAddress,
        deleteAddress,
        staffAccounts,
        saveStaffAccount,
        blogPosts,
        notifications,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
}

export function useClinic() {
  const ctx = useContext(ClinicContext);
  if (!ctx) {
    throw new Error('useClinic must be used within ClinicProvider');
  }
  return ctx;
}
