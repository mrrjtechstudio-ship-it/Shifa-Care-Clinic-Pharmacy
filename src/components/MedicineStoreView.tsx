'use client';

import { useMemo, useState } from 'react';
import {
  FileText,
  Pill,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { t } from '../i18n/translations';
import type { Medicine, MedicineCategory } from '../types/clinic';
import { filterMedicines, formatCurrency } from '../utils/clinicLogic';

const CATEGORIES: (MedicineCategory | 'All')[] = [
  'All',
  'Tablets',
  'Syrups',
  'Baby Care',
  'Diabetes Care',
  'Devices',
  'First Aid',
];

export function MedicineStoreView() {
  const {
    language,
    medicines,
    addToCart,
    cart,
    setCartOpen,
    selectedMedicine,
    setSelectedMedicine,
  } = useClinic();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<MedicineCategory | 'All'>('All');
  const [brand, setBrand] = useState<string>('All');
  const [rxFilter, setRxFilter] = useState<'all' | 'rx_only' | 'otc_only'>('all');
  const [maxPrice, setMaxPrice] = useState<number>(4000);
  const [detailQty, setDetailQty] = useState(1);

  const brands = useMemo(() => {
    const set = new Set(medicines.map((m) => m.brand));
    return ['All', ...Array.from(set).sort()];
  }, [medicines]);

  const filtered = useMemo(
    () =>
      filterMedicines(medicines, {
        query,
        category,
        brand,
        rxFilter,
        maxPrice,
      }),
    [medicines, query, category, brand, rxFilter, maxPrice]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const openDetail = (med: Medicine) => {
    setDetailQty(1);
    setSelectedMedicine(med);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-12">
      {/* Header & Cart Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t(language, 'featuredMedicines')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Search by brand or generic name. Prescription-only medicines require Rx upload at
            checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer tabular-nums"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Cart ({cartCount})</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 mb-8">
        <div className="grid md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <label htmlFor="store-search" className="sr-only">
              Search medicines
            </label>
            <input
              id="store-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(language, 'searchMedicinesPlaceholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="brand-filter" className="sr-only">
              Filter by brand
            </label>
            <select
              id="brand-filter"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b === 'All' ? 'All Brands' : b}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 flex items-center gap-3">
            <label htmlFor="price-range" className="text-xs font-medium text-slate-600 whitespace-nowrap tabular-nums">
              Max {formatCurrency(maxPrice)}
            </label>
            <input
              id="price-range"
              type="range"
              min={50}
              max={4000}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-teal-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          {/* Category Segmented Buttons */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  category === cat
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat === 'All' ? t(language, 'allCategories') : cat}
              </button>
            ))}
          </div>

          {/* Rx Filter Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'otc_only', label: t(language, 'otcOnly') },
                { id: 'rx_only', label: t(language, 'rxOnly') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRxFilter(opt.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                  rxFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Product Grid or Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Pill className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            No matching medicines found
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search query or adjusting the price and category filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setBrand('All');
              setRxFilter('all');
              setMaxPrice(4000);
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((med) => {
            const stockLabel =
              med.stockQty <= 0
                ? t(language, 'outOfStock')
                : med.stockQty <= med.lowStockThreshold
                ? t(language, 'lowStock')
                : t(language, 'inStock');
            return (
              <article
                key={med.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-teal-300 transition-colors"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => openDetail(med)}
                    className="w-full text-left block aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
                  >
                    <img
                      src={med.imageUrl}
                      alt={med.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                    />
                  </button>
                  <div className="p-5">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span>{med.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{med.brand}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          med.stockQty <= 0
                            ? 'text-rose-600 font-medium'
                            : med.stockQty <= med.lowStockThreshold
                            ? 'text-amber-700 font-medium'
                            : 'text-emerald-700 font-medium'
                        }
                      >
                        {stockLabel}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base font-semibold text-slate-900">
                      <button
                        type="button"
                        onClick={() => openDetail(med)}
                        className="text-left hover:text-teal-700 cursor-pointer"
                      >
                        {med.name}
                      </button>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">{med.genericName}</p>
                    {med.rxRequired && (
                      <p className="mt-2 text-xs font-medium text-amber-700 flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" />
                        Prescription required
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center justify-between gap-3">
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    {formatCurrency(med.price)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openDetail(med)}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => addToCart(med, 1)}
                      disabled={med.stockQty <= 0}
                      className="px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                    >
                      {t(language, 'addToCart')}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedMedicine && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full overflow-hidden shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="grid sm:grid-cols-12">
              <div className="sm:col-span-5 bg-slate-100 min-h-[220px]">
                <img
                  src={selectedMedicine.imageUrl}
                  alt={selectedMedicine.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-7 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs text-slate-500">
                      {selectedMedicine.category} · {selectedMedicine.brand}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedMedicine(null)}
                      aria-label="Close product details"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <h2 id="pdp-title" className="mt-2 text-xl font-bold text-slate-900">
                    {selectedMedicine.name}
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">{selectedMedicine.genericName}</p>
                  <p className="mt-3 text-2xl font-bold text-teal-700 tabular-nums">
                    {formatCurrency(selectedMedicine.price)}
                  </p>

                  <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                    <p className="font-semibold text-slate-900">Dosage &amp; Usage Information</p>
                    <p className="text-slate-600 leading-relaxed">{selectedMedicine.dosageInfo}</p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 tabular-nums">
                    <div>Batch: {selectedMedicine.batchNumber}</div>
                    <div>Expiry: {selectedMedicine.expiryDate}</div>
                    <div>Available Qty: {selectedMedicine.stockQty}</div>
                    <div>
                      Dispensing: {selectedMedicine.rxRequired ? 'Rx Verification Required' : 'OTC'}
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                  <div className="flex items-center border border-slate-300 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="px-3 py-2 text-sm font-semibold text-slate-700"
                    >
                      -
                    </button>
                    <span className="px-3 text-sm font-semibold tabular-nums">{detailQty}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDetailQty((q) => Math.min(selectedMedicine.stockQty || 1, q + 1))
                      }
                      aria-label="Increase quantity"
                      className="px-3 py-2 text-sm font-semibold text-slate-700"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={selectedMedicine.stockQty <= 0}
                    onClick={() => {
                      addToCart(selectedMedicine, detailQty);
                      setSelectedMedicine(null);
                      setCartOpen(true);
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                  >
                    {selectedMedicine.stockQty > 0
                      ? `${t(language, 'addToCart')} · ${formatCurrency(selectedMedicine.price * detailQty)}`
                      : t(language, 'outOfStock')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
