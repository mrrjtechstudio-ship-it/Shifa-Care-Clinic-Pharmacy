'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Edit3,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { CLINIC_IMAGES } from '../../data/seedData';
import type { Medicine, MedicineCategory } from '../../types/clinic';
import {
  exportMedicinesToCsv,
  formatCurrency,
  getExpiringMedicines,
  getLowStockMedicines,
  parseMedicinesCsv,
} from '../../utils/clinicLogic';

export function AdminOverviewPanel({
  onNavigateTab,
}: {
  onNavigateTab: (tab: 'inventory' | 'orders' | 'appointments') => void;
}) {
  const { appointments, orders, posSales, medicines } = useClinic();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const todayStr = '2026-12-05';
  const todaysAppts = appointments.filter((a) => a.date === todayStr);
  const pendingOrders = orders.filter(
    (o) => o.status === 'pending' || o.status === 'confirmed'
  );
  const lowStock = getLowStockMedicines(medicines);
  const expiringSoon = getExpiringMedicines(medicines, todayStr, 90);

  const totalOrderRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const totalPosRevenue = posSales.reduce((sum, s) => sum + s.total, 0);
  const totalApptRevenue = appointments
    .filter((a) => a.status === 'confirmed' || a.status === 'completed')
    .reduce((sum, a) => sum + a.fee, 0);

  const chartBars = useMemo(() => {
    if (period === 'daily') {
      return [
        { label: '9 AM', value: 1850 },
        { label: '11 AM', value: 3420 },
        { label: '1 PM', value: 2600 },
        { label: '4 PM', value: 4100 },
        { label: '6 PM', value: 5280 },
        { label: '8 PM', value: 2950 },
      ];
    }
    if (period === 'monthly') {
      return [
        { label: 'Jul', value: 142000 },
        { label: 'Aug', value: 158500 },
        { label: 'Sep', value: 171200 },
        { label: 'Oct', value: 164800 },
        { label: 'Nov', value: 192400 },
        { label: 'Dec', value: totalOrderRevenue + totalPosRevenue + totalApptRevenue + 48000 },
      ];
    }
    return [
      { label: 'Sat', value: 8400 },
      { label: 'Sun', value: 11200 },
      { label: 'Mon', value: 9600 },
      { label: 'Tue', value: 14300 },
      { label: 'Wed', value: 12100 },
      { label: 'Thu', value: totalOrderRevenue + totalPosRevenue + totalApptRevenue },
    ];
  }, [period, totalOrderRevenue, totalPosRevenue, totalApptRevenue]);

  const maxBar = Math.max(...chartBars.map((b) => b.value), 1);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('appointments')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-400 cursor-pointer"
        >
          <p className="text-xs text-slate-500">Today&apos;s Appointments</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {todaysAppts.length}
          </p>
          <p className="mt-1 text-xs text-teal-700 font-medium">
            {appointments.filter((a) => a.status === 'pending').length} pending approval
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-400 cursor-pointer"
        >
          <p className="text-xs text-slate-500">Active Medicine Orders</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {pendingOrders.length}
          </p>
          <p className="mt-1 text-xs text-amber-700 font-medium">
            {orders.filter((o) => o.rxStatus === 'pending_review').length} Rx awaiting review
          </p>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Combined Revenue</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(totalOrderRevenue + totalPosRevenue + totalApptRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Store + POS + Consultations
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('inventory')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-amber-400 cursor-pointer"
        >
          <p className="text-xs text-slate-500">Inventory Alerts</p>
          <p className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">
            {lowStock.length + expiringSoon.length}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {lowStock.length} low stock · {expiringSoon.length} expiring soon
          </p>
        </button>
      </div>

      {/* Revenue Chart + Alerts */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">Revenue Overview</h2>
              <p className="text-xs text-slate-500">Pharmacy + Clinic consultation collections</p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    period === p ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-3 pt-4">
            {chartBars.map((bar) => {
              const pct = Math.max(8, Math.round((bar.value / maxBar) * 100));
              return (
                <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-medium text-slate-600 tabular-nums">
                    {formatCurrency(bar.value)}
                  </span>
                  <div className="w-full max-w-[44px] bg-slate-100 rounded-t-lg h-36 flex items-end overflow-hidden">
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full bg-teal-600 rounded-t-lg transition-all duration-300"
                    />
                  </div>
                  <span className="text-xs text-slate-500">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Stock &amp; Expiry Alerts</h2>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {lowStock.map((m) => (
              <div
                key={`low-${m.id}`}
                className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{m.name}</p>
                  <p className="text-rose-700">Low Stock · Batch {m.batchNumber}</p>
                </div>
                <span className="font-bold text-rose-700 tabular-nums">{m.stockQty} left</span>
              </div>
            ))}
            {expiringSoon.map((m) => (
              <div
                key={`exp-${m.id}`}
                className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{m.name}</p>
                  <p className="text-amber-800">Expiring Soon · Batch {m.batchNumber}</p>
                </div>
                <span className="font-bold text-amber-800 tabular-nums">{m.expiryDate}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const CATEGORIES: MedicineCategory[] = [
  'Tablets',
  'Syrups',
  'Baby Care',
  'Diabetes Care',
  'Devices',
  'First Aid',
];

export function AdminInventoryPanel() {
  const { medicines, saveMedicine, deleteMedicine, importMedicinesBulk, user } = useClinic();
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'low_stock' | 'expiring'>('all');
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [isNew, setIsNew] = useState(false);

  const lowIds = new Set(getLowStockMedicines(medicines).map((m) => m.id));
  const expIds = new Set(getExpiringMedicines(medicines, '2026-12-05', 90).map((m) => m.id));

  const visible = medicines.filter((m) => {
    if (filterMode === 'low_stock' && !lowIds.has(m.id)) return false;
    if (filterMode === 'expiring' && !expIds.has(m.id)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.batchNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const startNew = () => {
    setIsNew(true);
    setEditing({
      id: `med-${Date.now()}`,
      name: '',
      genericName: '',
      brand: '',
      category: 'Tablets',
      dosageInfo: 'Use as directed by registered physician.',
      price: 0,
      costPrice: 0,
      stockQty: 0,
      batchNumber: '',
      expiryDate: '2028-06-30',
      imageUrl: CLINIC_IMAGES.tablets,
      rxRequired: false,
      barcode: String(8901002000 + medicines.length),
      lowStockThreshold: 15,
      active: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    await saveMedicine(editing, isNew);
    setEditing(null);
  };

  const handleCsvExport = () => {
    const csv = exportMedicinesToCsv(medicines);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'shifa-care-inventory.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseMedicinesCsv(text);
    if (parsed.length > 0) {
      await importMedicinesBulk(parsed);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, generic, or batch..."
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm w-64"
          />
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: `All (${medicines.length})` },
                { id: 'low_stock', label: `Low Stock (${lowIds.size})` },
                { id: 'expiring', label: `Expiring (${expIds.size})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  filterMode === f.id ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCsvExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Import CSV
            <input type="file" accept=".csv,text/csv" onChange={handleCsvImport} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Medicine
          </button>
        </div>
      </div>

      {/* Add / Edit Form Drawer */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-teal-300 rounded-2xl p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-slate-900">
            {isNew ? 'Add New Medicine' : `Edit ${editing.name}`}
          </h3>
          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Brand Name</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Generic Name</label>
              <input
                type="text"
                required
                value={editing.genericName}
                onChange={(e) => setEditing({ ...editing, genericName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Manufacturer</label>
              <input
                type="text"
                required
                value={editing.brand}
                onChange={(e) => setEditing({ ...editing, brand: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as MedicineCategory })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sell Price (BDT)</label>
              <input
                type="number"
                min={0}
                required
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Cost Price (BDT)</label>
              <input
                type="number"
                min={0}
                required
                value={editing.costPrice}
                onChange={(e) => setEditing({ ...editing, costPrice: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stock Quantity</label>
              <input
                type="number"
                min={0}
                required
                value={editing.stockQty}
                onChange={(e) => setEditing({ ...editing, stockQty: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Batch Number</label>
              <input
                type="text"
                required
                value={editing.batchNumber}
                onChange={(e) => setEditing({ ...editing, batchNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expiry Date</label>
              <input
                type="date"
                required
                value={editing.expiryDate}
                onChange={(e) => setEditing({ ...editing, expiryDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={editing.rxRequired}
                onChange={(e) => setEditing({ ...editing, rxRequired: e.target.checked })}
                className="accent-teal-600"
              />
              Prescription (Rx) Required
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Save Medicine
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Medicine</th>
              <th className="py-3 px-4 font-semibold">Category</th>
              <th className="py-3 px-4 font-semibold">Batch &amp; Expiry</th>
              <th className="py-3 px-4 font-semibold text-right">Price</th>
              <th className="py-3 px-4 font-semibold text-right">Cost</th>
              <th className="py-3 px-4 font-semibold text-right">Stock</th>
              <th className="py-3 px-4 font-semibold">Rx</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4">
                  <p className="font-semibold text-slate-900">{m.name}</p>
                  <p className="text-slate-500">{m.genericName}</p>
                </td>
                <td className="py-3 px-4 text-slate-600">{m.category}</td>
                <td className="py-3 px-4 tabular-nums">
                  <p className="text-slate-700 font-mono">{m.batchNumber}</p>
                  <p className={expIds.has(m.id) ? 'text-amber-700 font-semibold' : 'text-slate-500'}>
                    {m.expiryDate}
                  </p>
                </td>
                <td className="py-3 px-4 text-right font-semibold tabular-nums">
                  {formatCurrency(m.price)}
                </td>
                <td className="py-3 px-4 text-right text-slate-500 tabular-nums">
                  {formatCurrency(m.costPrice)}
                </td>
                <td className="py-3 px-4 text-right tabular-nums">
                  <span
                    className={
                      lowIds.has(m.id) ? 'text-rose-600 font-bold' : 'text-slate-900 font-medium'
                    }
                  >
                    {m.stockQty}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className={m.rxRequired ? 'text-amber-700 font-semibold' : 'text-slate-400'}>
                    {m.rxRequired ? 'Rx' : 'OTC'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNew(false);
                        setEditing({ ...m });
                      }}
                      aria-label={`Edit ${m.name}`}
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {user?.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => deleteMedicine(m.id)}
                        aria-label={`Delete ${m.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
