'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileUp,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { t } from '../i18n/translations';
import { uploadPrescriptionFile } from '../lib/uploads';
import type { Order } from '../types/clinic';
import { calculateOrderTotals, formatCurrency, validateCheckoutForm } from '../utils/clinicLogic';

export function CartCheckoutDrawer() {
  const {
    language,
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    settings,
    user,
    addresses,
    prescriptions,
    submitPrescription,
    placeOrder,
    setRoute,
  } = useClinic();

  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [patientName, setPatientName] = useState(user?.displayName || '');
  const [patientPhone, setPatientPhone] = useState(user?.phone || '+8801712345678');
  const [deliveryAddress, setDeliveryAddress] = useState(
    addresses.find((a) => a.isDefault)?.street
      ? `${addresses.find((a) => a.isDefault)?.street}, ${addresses.find((a) => a.isDefault)?.city}`
      : ''
  );
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bkash' | 'card'>('cod');
  const [paymentRef, setPaymentRef] = useState('');
  const [selectedRxId, setSelectedRxId] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string>('');
  const [uploadingRx, setUploadingRx] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!user) {
      setPatientName('');
      setPatientPhone('+8801712345678');
      setDeliveryAddress('');
      return;
    }
    if (user.displayName) {
      setPatientName((prev) => (prev.trim() ? prev : user.displayName));
    }
    if (user.phone) {
      setPatientPhone((prev) => (prev === '+8801712345678' || !prev.trim() ? user.phone || prev : prev));
    }
  }, [user]);

  useEffect(() => {
    const defAddr = addresses.find((a) => a.isDefault);
    if (defAddr?.street) {
      setDeliveryAddress((prev) => (prev.trim() ? prev : `${defAddr.street}, ${defAddr.city}`));
    }
  }, [addresses]);

  if (!cartOpen) return null;

  const totals = calculateOrderTotals(cart, fulfillmentType, settings);
  const userPrescriptions = prescriptions.filter(
    (p) => p.patientUid === (user?.uid || 'demo-patient-01')
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingRx(true);
    const result = await uploadPrescriptionFile(file);
    setUploadedFileName(result.fileName);
    setUploadedFileUrl(result.fileUrl);
    setSelectedRxId('');
    setUploadingRx(false);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasPrescription = Boolean(selectedRxId || uploadedFileName);
    const validation = validateCheckoutForm({
      patientName,
      patientPhone,
      fulfillmentType,
      deliveryAddress,
      paymentMethod,
      paymentRef,
      requiresRx: totals.requiresRx,
      hasPrescription,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      let rxId = selectedRxId;
      if (totals.requiresRx && !rxId && uploadedFileName) {
        const createdRx = await submitPrescription({
          patientUid: user?.uid || 'demo-patient-01',
          patientName: patientName.trim(),
          fileName: uploadedFileName,
          fileUrl: uploadedFileUrl || uploadedFileName,
          notes: 'Attached during pharmacy checkout.',
          status: 'pending',
        });
        rxId = createdRx.id;
      }

      const order = await placeOrder({
        patientUid: user?.uid || 'demo-patient-01',
        patientName: patientName.trim(),
        patientPhone: patientPhone.trim(),
        patientEmail: user?.email,
        fulfillmentType,
        deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress.trim() : undefined,
        paymentMethod,
        paymentRef: paymentMethod === 'bkash' ? paymentRef.trim() : undefined,
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        total: totals.total,
        items: cart.map((item) => ({
          medicineId: item.medicineId,
          name: item.name,
          qty: item.qty,
          unitPrice: item.price,
          rxRequired: item.rxRequired,
        })),
        itemNames: cart.map((i) => i.name),
        requiresRx: totals.requiresRx,
        prescriptionId: rxId || undefined,
        rxStatus: totals.requiresRx ? 'pending_review' : 'not_required',
        status: 'pending',
      });
      setConfirmedOrder(order);
      setStep('confirmed');
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to place order right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const closeDrawer = () => {
    setCartOpen(false);
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Checkout"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex justify-end"
    >
      <div className="bg-white w-full max-w-lg h-full flex flex-col border-l border-slate-200 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">
              {step === 'confirmed'
                ? 'Order Confirmed'
                : step === 'checkout'
                ? 'Checkout & Prescription'
                : t(language, 'cartTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart drawer"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="py-6 space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <p className="text-xs font-semibold text-teal-700">
                  Order {confirmedOrder.orderNumber}
                </p>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  Thank you, {confirmedOrder.patientName}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {confirmedOrder.requiresRx
                    ? 'Your prescription has been queued for licensed pharmacist verification before dispatch.'
                    : 'Your order is confirmed and queued for packing.'}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Fulfillment</span>
                  <span className="font-medium capitalize">{confirmedOrder.fulfillmentType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Payment</span>
                  <span className="font-medium uppercase">{confirmedOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Rx Status</span>
                  <span className="font-medium capitalize">
                    {confirmedOrder.rxStatus.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900 tabular-nums">
                  <span>Total</span>
                  <span>{formatCurrency(confirmedOrder.total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  setRoute('account');
                }}
                className="w-full py-3 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Track Order in My Account
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="mt-3 text-base font-semibold text-slate-900">Your cart is empty</p>
              <p className="mt-1 text-sm text-slate-500">
                Add medicines or health devices from our pharmacy catalog.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  setRoute('store');
                }}
                className="mt-5 px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Browse Medicines
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={item.medicineId}
                  className="flex gap-3.5 pb-4 border-b border-slate-100 items-center"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatCurrency(item.price)}
                      {item.rxRequired ? ' · Rx Required' : ''}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.medicineId, item.qty - 1)}
                        aria-label={`Decrease quantity for ${item.name}`}
                        className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-semibold w-6 text-center tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.medicineId, item.qty + 1)}
                        aria-label={`Increase quantity for ${item.name}`}
                        className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatCurrency(item.price * item.qty)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.medicineId)}
                      aria-label={`Remove ${item.name}`}
                      className="mt-2 text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              {/* Fulfillment Switch */}
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Fulfillment Method</p>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('delivery')}
                    className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      fulfillmentType === 'delivery'
                        ? 'bg-white text-teal-700 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    {t(language, 'delivery')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('pickup')}
                    className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      fulfillmentType === 'pickup'
                        ? 'bg-white text-teal-700 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    {t(language, 'pickup')}
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Recipient Name
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  {errors.patientName && (
                    <p className="text-xs text-rose-600 mt-1">{errors.patientName}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    Mobile Phone
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  {errors.patientPhone && (
                    <p className="text-xs text-rose-600 mt-1">{errors.patientPhone}</p>
                  )}
                </div>
              </div>

              {fulfillmentType === 'delivery' ? (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="chk-address" className="text-xs font-medium text-slate-700">
                      Delivery Address
                    </label>
                    {addresses.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        {addresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => setDeliveryAddress(`${addr.street}, ${addr.city}`)}
                            className="text-[11px] font-medium text-teal-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" />
                            {addr.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <textarea
                    id="chk-address"
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Flat, House, Road, Area, City"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  {errors.deliveryAddress && (
                    <p className="text-xs text-rose-600 mt-1">{errors.deliveryAddress}</p>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900">
                  Pickup at Pharmacy Counter: {settings.address} ({settings.workingHoursText})
                </div>
              )}

              {/* Prescription Upload Section */}
              {totals.requiresRx && (
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                  <div>
                    <p className="text-xs font-bold text-amber-950">
                      Prescription Upload Required
                    </p>
                    <p className="text-xs text-amber-900 mt-0.5">
                      One or more medicines in your cart require a valid doctor prescription.
                    </p>
                  </div>

                  <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border border-dashed border-amber-400 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-amber-50/40">
                    <FileUp className="w-4 h-4 text-teal-700" />
                    <span>
                      {uploadingRx
                        ? 'Uploading prescription...'
                        : uploadedFileName
                        ? `Attached: ${uploadedFileName}`
                        : 'Upload Prescription Photo / PDF'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>

                  {userPrescriptions.length > 0 && (
                    <div>
                      <label htmlFor="saved-rx-select" className="block text-[11px] font-medium text-amber-950 mb-1">
                        Or select an existing uploaded prescription
                      </label>
                      <select
                        id="saved-rx-select"
                        value={selectedRxId}
                        onChange={(e) => {
                          setSelectedRxId(e.target.value);
                          if (e.target.value) setUploadedFileName('');
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs"
                      >
                        <option value="">-- Choose saved prescription --</option>
                        {userPrescriptions.map((rx) => (
                          <option key={rx.id} value={rx.id}>
                            {rx.fileName} ({rx.status})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {errors.prescription && (
                    <p className="text-xs font-medium text-rose-700">{errors.prescription}</p>
                  )}
                </div>
              )}

              {/* Payment Method */}
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Payment Method</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'cod', label: 'Cash on Delivery' },
                      { id: 'bkash', label: 'bKash' },
                      { id: 'card', label: 'Card / POS' },
                    ] as const
                  ).map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`py-2 px-2 rounded-xl border text-xs font-medium cursor-pointer ${
                        paymentMethod === pm.id
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
                {paymentMethod === 'bkash' && (
                  <div className="mt-3 space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs text-slate-600">
                      Send {formatCurrency(totals.total)} to Merchant bKash:{' '}
                      <strong className="tabular-nums">{settings.bkashMerchantNumber}</strong>
                    </p>
                    <label htmlFor="bkash-trx" className="sr-only">
                      bKash TrxID
                    </label>
                    <input
                      id="bkash-trx"
                      type="text"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="Enter bKash TrxID (e.g. BK9X42LM81)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                    {errors.paymentRef && (
                      <p className="text-xs text-rose-600">{errors.paymentRef}</p>
                    )}
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer Totals */}
        {step !== 'confirmed' && cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            {errors.form && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {errors.form}
              </div>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t(language, 'subtotal')}</span>
                <span className="tabular-nums">{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t(language, 'deliveryFee')}</span>
                <span className="tabular-nums">
                  {totals.deliveryFee === 0
                    ? t(language, 'freeDelivery')
                    : formatCurrency(totals.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 text-base pt-1 border-t border-slate-200">
                <span>{t(language, 'total')}</span>
                <span className="tabular-nums">{formatCurrency(totals.total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
              >
                {t(language, 'checkout')}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Placing Order...' : t(language, 'placeOrder')}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
