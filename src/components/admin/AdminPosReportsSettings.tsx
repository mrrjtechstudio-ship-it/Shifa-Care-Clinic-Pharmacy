'use client';

import React, { useMemo, useState } from 'react';
import {
  Barcode,
  Download,
  Minus,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import type { PosSale, PosSaleItem } from '../../types/clinic';
import { calculatePosTotals, formatCurrency } from '../../utils/clinicLogic';

export function AdminPosPanel() {
  const { medicines, user, createPosSale, posSales, settings } = useClinic();
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<PosSaleItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bkash' | 'card'>('cash');
  const [receiptSale, setReceiptSale] = useState<PosSale | null>(null);

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return medicines.slice(0, 8);
    return medicines
      .filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.genericName.toLowerCase().includes(q) ||
          m.barcode.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [medicines, search]);

  const addMed = (medicineId: string) => {
    const med = medicines.find((m) => m.id === medicineId);
    if (!med || med.stockQty <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.medicineId === med.id);
      if (existing) {
        return prev.map((i) =>
          i.medicineId === med.id ? { ...i, qty: Math.min(med.stockQty, i.qty + 1) } : i
        );
      }
      return [
        ...prev,
        {
          medicineId: med.id,
          name: med.name,
          qty: 1,
          unitPrice: med.price,
          costPrice: med.costPrice,
        },
      ];
    });
  };

  const handleBarcodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const exact = medicines.find(
      (m) => m.barcode.toLowerCase() === search.trim().toLowerCase()
    );
    if (exact) {
      addMed(exact.id);
      setSearch('');
    }
  };

  const totals = calculatePosTotals(cart, discount);

  const handleCompleteSale = async () => {
    if (cart.length === 0 || !user) return;
    const sale = await createPosSale({
      cashierUid: user.uid,
      cashierName: user.displayName,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim() || undefined,
      items: cart,
      itemNames: cart.map((i) => i.name),
      subtotal: totals.subtotal,
      discount: totals.discount,
      total: totals.total,
      paymentMethod,
    });
    setReceiptSale(sale);
    setCart([]);
    setDiscount(0);
    setCustomerPhone('');
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Left: Quick Search / Barcode Scanner */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="relative">
            <Barcode className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleBarcodeKeyDown}
              placeholder="Scan barcode (press Enter) or search medicine name..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="mt-4 grid sm:grid-cols-2 gap-2.5">
            {matches.map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={m.stockQty <= 0}
                onClick={() => addMed(m.id)}
                className="text-left p-3 rounded-xl border border-slate-200 hover:border-teal-500 disabled:opacity-50 flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{m.name}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Stock: {m.stockQty} · #{m.barcode}
                  </p>
                </div>
                <span className="text-xs font-bold text-teal-700 tabular-nums shrink-0">
                  {formatCurrency(m.price)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Recent POS Receipts */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-700">Recent Counter Receipts</h3>
          {posSales.slice(0, 4).map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between text-xs py-2 border-b border-slate-100 last:border-0"
            >
              <div>
                <p className="font-semibold text-slate-900 tabular-nums">{s.receiptNumber}</p>
                <p className="text-slate-500">
                  {s.customerName} · {s.itemNames.length} items
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold tabular-nums">{formatCurrency(s.total)}</span>
                <button
                  type="button"
                  onClick={() => setReceiptSale(s)}
                  className="text-teal-700 font-medium hover:underline cursor-pointer"
                >
                  Receipt
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Current Counter Cart & Checkout */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 h-fit">
        <div className="space-y-4">
          <h2 className="text-base font-bold text-slate-900">Quick In-Store Billing</h2>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer name"
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          {cart.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Select medicines or scan a barcode to start a counter bill.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {cart.map((item) => (
                <div
                  key={item.medicineId}
                  className="flex items-center justify-between gap-2 text-xs py-2 border-b border-slate-100"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 truncate">{item.name}</p>
                    <p className="text-slate-500 tabular-nums">{formatCurrency(item.unitPrice)}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) =>
                          prev
                            .map((i) =>
                              i.medicineId === item.medicineId ? { ...i, qty: i.qty - 1 } : i
                            )
                            .filter((i) => i.qty > 0)
                        )
                      }
                      className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-semibold tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => addMed(item.medicineId)}
                      className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) => prev.filter((i) => i.medicineId !== item.medicineId))
                      }
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="pos-discount" className="text-slate-600">
              Discount (BDT)
            </label>
            <input
              id="pos-discount"
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value))}
              className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 text-right tabular-nums"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(['cash', 'bkash', 'card'] as const).map((pm) => (
              <button
                key={pm}
                type="button"
                onClick={() => setPaymentMethod(pm)}
                className={`py-1.5 rounded-lg border text-xs font-semibold uppercase cursor-pointer ${
                  paymentMethod === pm
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                {pm}
              </button>
            ))}
          </div>

          <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 tabular-nums">
            <span>Net Total</span>
            <span>{formatCurrency(totals.total)}</span>
          </div>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={handleCompleteSale}
            className="w-full py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
          >
            Complete Sale &amp; Print Receipt
          </button>
        </div>
      </div>

      {/* Printable POS Receipt Modal */}
      {receiptSale && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Printable POS Receipt"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-200 space-y-4 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{settings.clinicName}</h3>
                <p className="text-[11px] text-slate-500">{settings.address}</p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptSale(null)}
                className="no-print p-1 rounded border border-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="border-y border-dashed border-slate-300 py-2 text-xs space-y-0.5 tabular-nums">
              <p>Receipt: {receiptSale.receiptNumber}</p>
              <p>Customer: {receiptSale.customerName}</p>
              <p>Cashier: {receiptSale.cashierName}</p>
            </div>
            <div className="space-y-1.5 text-xs tabular-nums">
              {receiptSale.items.map((item) => (
                <div key={item.medicineId} className="flex justify-between">
                  <span>
                    {item.name} × {item.qty}
                  </span>
                  <span>{formatCurrency(item.unitPrice * item.qty)}</span>
                </div>
              ))}
              {receiptSale.discount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Discount</span>
                  <span>-{formatCurrency(receiptSale.discount)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm">
                <span>Total ({receiptSale.paymentMethod.toUpperCase()})</span>
                <span>{formatCurrency(receiptSale.total)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminReportsPanel() {
  const { orders, posSales, appointments, medicines } = useClinic();

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const orderRev = validOrders.reduce((s, o) => s + o.total, 0);
    const posRev = posSales.reduce((s, p) => s + p.total, 0);
    const apptRev = appointments
      .filter((a) => a.status === 'confirmed' || a.status === 'completed')
      .reduce((s, a) => s + a.fee, 0);

    const medMap = new Map(medicines.map((m) => [m.id, m]));
    let cogs = 0;
    const itemSales: Record<string, { name: string; qty: number; revenue: number }> = {};

    for (const o of validOrders) {
      for (const i of o.items) {
        const med = medMap.get(i.medicineId);
        cogs += (med?.costPrice ?? i.unitPrice * 0.75) * i.qty;
        itemSales[i.medicineId] = itemSales[i.medicineId] || {
          name: i.name,
          qty: 0,
          revenue: 0,
        };
        itemSales[i.medicineId].qty += i.qty;
        itemSales[i.medicineId].revenue += i.unitPrice * i.qty;
      }
    }

    for (const s of posSales) {
      for (const i of s.items) {
        cogs += i.costPrice * i.qty;
        itemSales[i.medicineId] = itemSales[i.medicineId] || {
          name: i.name,
          qty: 0,
          revenue: 0,
        };
        itemSales[i.medicineId].qty += i.qty;
        itemSales[i.medicineId].revenue += i.unitPrice * i.qty;
      }
    }

    const topSelling = Object.values(itemSales).sort((a, b) => b.revenue - a.revenue);
    return {
      orderRev,
      posRev,
      apptRev,
      totalRev: orderRev + posRev + apptRev,
      grossProfit: orderRev + posRev - cogs + apptRev,
      topSelling,
    };
  }, [orders, posSales, appointments, medicines]);

  const exportCsv = () => {
    const lines = [
      'Metric,Amount_BDT',
      `Online Pharmacy Sales,${stats.orderRev}`,
      `POS Counter Sales,${stats.posRev}`,
      `Doctor Consultation Revenue,${stats.apptRev}`,
      `Total Revenue,${stats.totalRev}`,
      `Estimated Gross Profit,${Math.round(stats.grossProfit)}`,
      '',
      'Top Selling Medicine,Units Sold,Revenue_BDT',
      ...stats.topSelling.map((t) => `"${t.name}",${t.qty},${t.revenue}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shifa-care-financial-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Sales, Profit &amp; Clinic Reports</h2>
          <p className="text-xs text-slate-500">Exportable financial and utilization summary</p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total Revenue</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(stats.totalRev)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Estimated Gross Profit</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatCurrency(Math.round(stats.grossProfit))}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Online + POS Sales</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(stats.orderRev + stats.posRev)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Consultation Fees</p>
          <p className="mt-2 text-2xl font-bold text-teal-700 tabular-nums">
            {formatCurrency(stats.apptRev)}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Top-Selling Medicines</h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Medicine Name</th>
              <th className="py-3 px-4 font-semibold text-right">Units Sold</th>
              <th className="py-3 px-4 font-semibold text-right">Sales Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {stats.topSelling.map((row) => (
              <tr key={row.name}>
                <td className="py-3 px-4 font-medium text-slate-900">{row.name}</td>
                <td className="py-3 px-4 text-right tabular-nums">{row.qty}</td>
                <td className="py-3 px-4 text-right font-semibold tabular-nums">
                  {formatCurrency(row.revenue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettingsPanel() {
  const {
    settings,
    updateSettings,
    staffAccounts,
    saveStaffAccount,
    notifications,
    showToast,
  } = useClinic();
  const [form, setForm] = useState(settings);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(form);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">Clinic, Delivery &amp; Payment Settings</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Clinic Name</label>
            <input
              type="text"
              value={form.clinicName}
              onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Lead Physician</label>
            <input
              type="text"
              value={form.doctorName}
              onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Registration No.</label>
            <input
              type="text"
              value={form.registrationNumber}
              onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Delivery Charge (BDT)</label>
            <input
              type="number"
              min={0}
              value={form.deliveryCharge}
              onChange={(e) => setForm({ ...form, deliveryCharge: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Free Delivery Threshold (BDT)
            </label>
            <input
              type="number"
              min={0}
              value={form.freeDeliveryThreshold}
              onChange={(e) =>
                setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">bKash Merchant No.</label>
            <input
              type="text"
              value={form.bkashMerchantNumber}
              onChange={(e) => setForm({ ...form, bkashMerchantNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
        >
          Save Clinic Settings
        </button>
      </form>

      {/* Staff Accounts & Permissions */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">Staff Accounts &amp; Role Permissions</h3>
        <div className="space-y-3">
          {staffAccounts.map((st) => (
            <div
              key={st.uid}
              className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs"
            >
              <div>
                <p className="font-bold text-slate-900">{st.name}</p>
                <p className="text-slate-500">
                  {st.email} · Role: <span className="uppercase font-semibold">{st.role}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {(['inventory', 'orders', 'appointments', 'pos'] as const).map((perm) => (
                  <label key={perm} className="inline-flex items-center gap-1 capitalize">
                    <input
                      type="checkbox"
                      checked={st.permissions[perm]}
                      onChange={(e) =>
                        saveStaffAccount({
                          ...st,
                          permissions: { ...st.permissions, [perm]: e.target.checked },
                        })
                      }
                      className="accent-teal-600"
                    />
                    {perm}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newStaffName.trim() || !newStaffEmail.trim() || newStaffPassword.length < 6) {
              showToast('Enter staff name, email, and a password (6+ chars).');
              return;
            }
            await saveStaffAccount({
              uid: `staff-${Date.now()}`,
              name: newStaffName.trim(),
              email: newStaffEmail.trim(),
              password: newStaffPassword,
              role: 'staff',
              active: true,
              permissions: {
                inventory: true,
                orders: true,
                appointments: true,
                pos: true,
                reports: false,
                settings: false,
              },
            });
            setNewStaffName('');
            setNewStaffEmail('');
            setNewStaffPassword('');
          }}
          className="grid sm:grid-cols-4 gap-2 pt-2"
        >
          <input
            type="text"
            value={newStaffName}
            onChange={(e) => setNewStaffName(e.target.value)}
            placeholder="New pharmacist name"
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="email"
            value={newStaffEmail}
            onChange={(e) => setNewStaffEmail(e.target.value)}
            placeholder="Pharmacist email"
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="password"
            value={newStaffPassword}
            onChange={(e) => setNewStaffPassword(e.target.value)}
            placeholder="Initial password (6+ chars)"
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            Add Staff Member
          </button>
        </form>
      </div>

      {/* Email / SMS / WhatsApp Notification Hooks Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <h3 className="text-base font-bold text-slate-900">
          Automated Notification Hooks (Email / SMS / WhatsApp)
        </h3>
        {notifications.length === 0 ? (
          <p className="text-xs text-slate-500">
            Order confirmations and appointment reminders will appear here as queued gateway hooks.
          </p>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {notifications.slice(0, 10).map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <p className="font-semibold text-slate-900">
                  [{n.channel.toUpperCase()}] {n.subject} → {n.recipient}
                </p>
                <p className="text-slate-600 mt-0.5">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
