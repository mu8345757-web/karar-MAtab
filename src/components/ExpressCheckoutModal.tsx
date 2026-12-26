import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import { LOGO_URL } from '../data/catalog';
import { PAKISTAN_CITIES, submitOrderToSupabase, validatePhone } from '../services/api';
import { validateAndApplyCoupon } from '../services/storeExtras';
import {
  CartItem,
  CouponCode,
  CustomerAddress,
  CustomerProfile,
  OrderReceipt,
} from '../types';
import { ResilientImage } from './ResilientImage';

interface ExpressCheckoutModalProps {
  isOpen: boolean;
  items: CartItem[];
  isSignedIn: boolean;
  customerProfile?: CustomerProfile;
  defaultAddress?: CustomerAddress | null;
  onClose: () => void;
  onBackToCart: () => void;
  onOrderConfirmed: (receipt: OrderReceipt) => void;
  onTrackOrder: (orderId?: string) => void;
}

type CheckoutStep = 'shipping' | 'payment' | 'review' | 'confirmed';
type ShippingMethod = 'standard' | 'express';
type PaymentOption = 'cod' | 'wallet' | 'bank';

const GUEST_SAVED_KEY = 'karar_matab_guest_shipping_v1';

const PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad (ICT)',
  'Azad Kashmir',
  'Gilgit-Baltistan',
];

export const ExpressCheckoutModal: React.FC<ExpressCheckoutModalProps> = ({
  isOpen,
  items,
  isSignedIn,
  customerProfile,
  defaultAddress,
  onClose,
  onBackToCart,
  onOrderConfirmed,
  onTrackOrder,
}) => {
  const [step, setStep] = useState<CheckoutStep>('shipping');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('Lahore');
  const [province, setProvince] = useState('Punjab');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [billingSame, setBillingSame] = useState(true);
  const [saveInfo, setSaveInfo] = useState(true);

  const [paymentOption, setPaymentOption] = useState<PaymentOption>('cod');
  const [walletNumber, setWalletNumber] = useState('');
  const [onlinePaymentReviewed, setOnlinePaymentReviewed] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [promoErr, setPromoErr] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedReceipt, setConfirmedReceipt] = useState<OrderReceipt | null>(
    null
  );
  const [copiedOrderId, setCopiedOrderId] = useState(false);

  // Hydrate initial fields when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setStep('shipping');
    setFormError(null);
    setConfirmedReceipt(null);
    setOnlinePaymentReviewed(false);

    try {
      const savedGuest = localStorage.getItem(GUEST_SAVED_KEY);
      if (savedGuest) {
        const parsed = JSON.parse(savedGuest);
        setEmail(parsed.email || customerProfile?.email || '');
        setPhone(parsed.phone || defaultAddress?.phone || customerProfile?.phone || '');
        setFullName(
          parsed.fullName ||
            defaultAddress?.recipientName ||
            customerProfile?.fullName ||
            ''
        );
        setAddressLine1(parsed.addressLine1 || defaultAddress?.streetAddress || '');
        setAddressLine2(parsed.addressLine2 || '');
        setCity(parsed.city || defaultAddress?.city || customerProfile?.city || 'Lahore');
        setProvince(parsed.province || 'Punjab');
        setPostalCode(parsed.postalCode || '');
        return;
      }
    } catch {
      // ignore
    }

    setEmail(customerProfile?.email || '');
    setPhone(defaultAddress?.phone || customerProfile?.phone || '');
    setFullName(defaultAddress?.recipientName || customerProfile?.fullName || '');
    setAddressLine1(defaultAddress?.streetAddress || '');
    setCity(defaultAddress?.city || customerProfile?.city || 'Lahore');
  }, [isOpen, customerProfile, defaultAddress]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const discount = appliedCoupon
    ? appliedCoupon.discountType === 'percent'
      ? Math.round((subtotal * appliedCoupon.value) / 100)
      : Math.min(subtotal, appliedCoupon.value)
    : 0;
  const shippingFee = shippingMethod === 'express' ? 350 : 0;
  const total = Math.max(0, subtotal - discount) + shippingFee;

  const handleApplyCoupon = () => {
    const res = validateAndApplyCoupon(promoCode, subtotal);
    if (res.valid && res.coupon) {
      setAppliedCoupon(res.coupon);
      setPromoErr(false);
      setPromoMsg(res.message);
    } else {
      setAppliedCoupon(null);
      setPromoErr(true);
      setPromoMsg(res.message);
    }
  };

  const paymentMethodLabel =
    paymentOption === 'cod'
      ? 'Cash on Delivery (COD)'
      : paymentOption === 'wallet'
      ? `JazzCash / Easypaisa${walletNumber ? ` (${walletNumber})` : ''}`
      : 'Direct Bank Transfer (Meezan Bank)';

  const shippingLabel =
    shippingMethod === 'express' ? 'Express Courier' : 'Standard Courier';

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim()) {
      setFormError('Please enter your Full Name.');
      return;
    }
    const phoneErr = validatePhone(phone);
    if (phoneErr) {
      setFormError(phoneErr);
      return;
    }
    if (!addressLine1.trim() || addressLine1.trim().length < 5) {
      setFormError('Please enter a valid street address (Address Line 1).');
      return;
    }
    if (!city.trim()) {
      setFormError('Please enter your delivery city.');
      return;
    }

    if (saveInfo) {
      try {
        localStorage.setItem(
          GUEST_SAVED_KEY,
          JSON.stringify({
            email: email.trim(),
            phone: phone.trim(),
            fullName: fullName.trim(),
            addressLine1: addressLine1.trim(),
            addressLine2: addressLine2.trim(),
            city: city.trim(),
            province,
            postalCode: postalCode.trim(),
          })
        );
      } catch {
        // ignore
      }
    }

    setStep('payment');
  };

  const handleContinueToReview = () => {
    setFormError(null);
    if (paymentOption === 'wallet') {
      const targetPhone = walletNumber.trim() || phone.trim();
      const err = validatePhone(targetPhone);
      if (err) {
        setFormError('Please enter a valid 11-digit JazzCash / Easypaisa number.');
        return;
      }
      if (!walletNumber.trim()) {
        setWalletNumber(phone.trim());
      }
    }
    setStep('review');
  };

  const handleConfirmOrder = async () => {
    setFormError(null);
    setIsSubmitting(true);

    const fullAddress = [
      addressLine1.trim(),
      addressLine2.trim(),
      city.trim(),
      province,
      postalCode.trim(),
      country,
    ]
      .filter(Boolean)
      .join(', ');

    const receipt: OrderReceipt = {
      orderId: `KM-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: fullName.trim(),
      customerEmail: customerProfile?.email
        ? customerProfile.email.trim().toLowerCase()
        : undefined,
      phone: phone.trim(),
      city: city.trim(),
      address: fullAddress,
      paymentMethod: paymentMethodLabel,
      items: [...items],
      subtotal,
      deliveryFee: shippingFee,
      discount,
      total,
      createdAt: new Date().toLocaleString(),
      status: 'Awaiting Confirmation',
    };

    try {
      await submitOrderToSupabase(receipt);
      setConfirmedReceipt(receipt);
      setStep('confirmed');
      onOrderConfirmed(receipt);
    } catch {
      setConfirmedReceipt(receipt);
      setStep('confirmed');
      onOrderConfirmed(receipt);
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepIndex =
    step === 'shipping' ? 1 : step === 'payment' ? 2 : 3;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Express Checkout"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-2 sm:p-5 overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[#dce6de] overflow-hidden my-auto max-h-[95vh] flex flex-col">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[#e5ece7] bg-white shrink-0">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToCart}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#404942] hover:text-[#054223]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Cart</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 pl-4 border-l border-[#e5ece7]">
              <ResilientImage
                src={LOGO_URL}
                alt="Karar Matab"
                className="w-6 h-6 object-contain"
                fallbackLabel="KM"
              />
              <span className="text-xs font-extrabold tracking-wider text-[#054223] uppercase">
                KARAR MATAB
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#404942]">
              <Lock className="w-3.5 h-3.5 text-[#054223]" />
              <span>Secure Checkout</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="p-1.5 rounded-lg text-[#707971] hover:text-[#101f16] hover:bg-[#f3f8f4]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-6 flex-1">
          {step === 'confirmed' && confirmedReceipt ? (
            /* Step 4: Order Confirmation View */
            <div className="max-w-lg mx-auto py-4 text-center flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-[#e3f1e6] text-[#149e49] flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <h2 className="font-display-serif text-xl sm:text-2xl font-extrabold text-[#101f16]">
                  Order #{confirmedReceipt.orderId} Confirmed
                </h2>
                <p className="text-xs sm:text-sm text-[#404942] mt-1.5">
                  Jazak Allah Khair,{' '}
                  <strong className="text-[#101f16]">
                    {confirmedReceipt.customerName}
                  </strong>
                  ! Your pure Unani remedies are queued for dispatch to{' '}
                  <strong className="text-[#101f16]">
                    {confirmedReceipt.city}
                  </strong>
                  .
                </p>
              </div>

              {/* Save / Copy Order ID Box */}
              <div className="w-full rounded-xl border-2 border-dashed border-[#054223]/40 bg-[#f1faf4] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-left">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#054223] block">
                    Save or Copy Your Order ID for Tracking
                  </span>
                  <span className="text-lg font-extrabold text-[#101f16] tabular-nums tracking-wide">
                    {confirmedReceipt.orderId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        confirmedReceipt.orderId
                      );
                    } catch {
                      // ignore clipboard restrictions
                    }
                    setCopiedOrderId(true);
                    setTimeout(() => setCopiedOrderId(false), 2500);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-xs font-extrabold transition-colors"
                >
                  {copiedOrderId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#f6c431]" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Order ID</span>
                    </>
                  )}
                </button>
              </div>

              <div className="w-full rounded-xl border border-[#dce6de] bg-[#f8faf8] p-4 flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#707971]">Payment Method</span>
                  <span className="font-extrabold text-[#101f16]">
                    {confirmedReceipt.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#707971]">Contact Number</span>
                  <span className="font-extrabold text-[#101f16] tabular-nums">
                    {confirmedReceipt.phone}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#707971]">Shipping</span>
                  <span className="font-extrabold text-[#101f16]">
                    {shippingLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#dce6de]">
                  <span className="font-bold text-[#101f16]">Total</span>
                  <span className="font-extrabold text-[#054223] tabular-nums text-sm">
                    Rs. {confirmedReceipt.total.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="w-full grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onTrackOrder(confirmedReceipt.orderId)}
                  className="py-2.5 px-4 rounded-lg border border-[#cbd5ce] hover:border-[#054223] bg-white text-xs sm:text-sm font-bold text-[#101f16] transition-colors"
                >
                  Track Order
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-xs sm:text-sm font-extrabold transition-colors"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Checkout Title + Guest Badge + Stepper */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display-serif text-xl sm:text-2xl font-extrabold text-[#101f16]">
                    Checkout
                  </h2>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e3f1e6] text-[#054223] text-[11px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      {isSignedIn && customerProfile?.fullName
                        ? `Signed in: ${customerProfile.fullName}`
                        : 'Guest Checkout (No Account Needed)'}
                    </span>
                  </span>
                </div>

                {/* 3-Step Indicator */}
                <div className="flex items-center gap-2 sm:gap-4 text-xs font-bold">
                  {[
                    { num: 1, key: 'shipping' as const, label: 'Shipping' },
                    { num: 2, key: 'payment' as const, label: 'Payment' },
                    { num: 3, key: 'review' as const, label: 'Review' },
                  ].map((s, idx) => {
                    const isCompleted = stepIndex > s.num;
                    const isActive = stepIndex === s.num;
                    return (
                      <React.Fragment key={s.key}>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold ${
                              isCompleted
                                ? 'bg-[#149e49] text-white'
                                : isActive
                                ? 'bg-[#054223] text-white'
                                : 'bg-[#e8eeea] text-[#707971]'
                            }`}
                          >
                            {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.num}
                          </span>
                          <span
                            className={
                              isActive || isCompleted
                                ? 'text-[#101f16]'
                                : 'text-[#707971]'
                            }
                          >
                            {s.label}
                          </span>
                        </div>
                        {idx < 2 ? (
                          <div
                            className={`flex-1 h-[2px] max-w-[60px] ${
                              stepIndex > s.num ? 'bg-[#149e49]' : 'bg-[#dce6de]'
                            }`}
                          />
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {formError ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#fff2f2] border border-[#f5c2c2] px-3.5 py-2.5 text-xs font-bold text-[#ba1a1a]"
                >
                  {formError}
                </div>
              ) : null}

              {/* Main Two-Column Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Step Form */}
                <div className="lg:col-span-7">
                  {step === 'shipping' ? (
                    <form
                      onSubmit={handleContinueToPayment}
                      className="flex flex-col gap-4"
                    >
                      {/* Contact Information */}
                      <div className="flex flex-col gap-2.5">
                        <h3 className="text-xs font-extrabold text-[#101f16] uppercase tracking-wide">
                          Contact Information
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="exp-email"
                              className="text-[11px] font-bold text-[#404942]"
                            >
                              Email address (optional)
                            </label>
                            <input
                              id="exp-email"
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="name@example.com"
                              className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="exp-phone"
                              className="text-[11px] font-bold text-[#404942]"
                            >
                              Mobile / WhatsApp *
                            </label>
                            <input
                              id="exp-phone"
                              type="tel"
                              required
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="03001234567"
                              className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Shipping Address */}
                      <div className="flex flex-col gap-2.5">
                        <h3 className="text-xs font-extrabold text-[#101f16] uppercase tracking-wide">
                          Shipping Address
                        </h3>
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="exp-fullname"
                            className="text-[11px] font-bold text-[#404942]"
                          >
                            Full Name *
                          </label>
                          <input
                            id="exp-fullname"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Recipient full name"
                            className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="exp-addr1"
                            className="text-[11px] font-bold text-[#404942]"
                          >
                            Address Line 1 *
                          </label>
                          <input
                            id="exp-addr1"
                            type="text"
                            required
                            value={addressLine1}
                            onChange={(e) => setAddressLine1(e.target.value)}
                            placeholder="House #, Street, Block / Mohalla"
                            className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="exp-addr2"
                            className="text-[11px] font-bold text-[#404942]"
                          >
                            Address Line 2 (Optional)
                          </label>
                          <input
                            id="exp-addr2"
                            type="text"
                            value={addressLine2}
                            onChange={(e) => setAddressLine2(e.target.value)}
                            placeholder="Apartment, sector, landmark, etc."
                            className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="exp-city"
                              className="text-[11px] font-bold text-[#404942]"
                            >
                              City *
                            </label>
                            <input
                              id="exp-city"
                              list="exp-pakistan-cities"
                              required
                              value={city}
                              onChange={(e) => setCity(e.target.value)}
                              placeholder="Lahore / Karachi / Faisalabad"
                              className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                            />
                            <datalist id="exp-pakistan-cities">
                              {PAKISTAN_CITIES.map((c) => (
                                <option key={c} value={c} />
                              ))}
                            </datalist>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="exp-province"
                              className="text-[11px] font-bold text-[#404942]"
                            >
                              State / Province
                            </label>
                            <select
                              id="exp-province"
                              value={province}
                              onChange={(e) => setProvince(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                            >
                              {PROVINCES.map((prov) => (
                                <option key={prov} value={prov}>
                                  {prov}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="exp-zip"
                              className="text-[11px] font-bold text-[#404942]"
                            >
                              ZIP / Postal Code
                            </label>
                            <input
                              id="exp-zip"
                              type="text"
                              value={postalCode}
                              onChange={(e) => setPostalCode(e.target.value)}
                              placeholder="e.g. 54000"
                              className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="exp-country"
                              className="text-[11px] font-bold text-[#404942]"
                            >
                              Country
                            </label>
                            <select
                              id="exp-country"
                              value={country}
                              onChange={(e) => setCountry(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                            >
                              <option value="Pakistan">Pakistan</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Shipping Method */}
                      <div className="flex flex-col gap-2">
                        <h3 className="text-xs font-extrabold text-[#101f16] uppercase tracking-wide">
                          Shipping Method
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setShippingMethod('standard')}
                            className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-left transition-all ${
                              shippingMethod === 'standard'
                                ? 'border-[#054223] bg-[#f3f8f4] ring-1 ring-[#054223]'
                                : 'border-[#dce6de] bg-white hover:border-[#054223]/50'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-extrabold text-[#101f16] block">
                                Standard Courier (2–4 Days)
                              </span>
                            </div>
                            <span className="text-xs font-extrabold text-[#054223] shrink-0">
                              FREE
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShippingMethod('express')}
                            className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-left transition-all ${
                              shippingMethod === 'express'
                                ? 'border-[#054223] bg-[#f3f8f4] ring-1 ring-[#054223]'
                                : 'border-[#dce6de] bg-white hover:border-[#054223]/50'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-extrabold text-[#101f16] block">
                                Express Next-Day Dispatch
                              </span>
                            </div>
                            <span className="text-xs font-extrabold text-[#101f16] tabular-nums shrink-0">
                              Rs. 350
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Checkboxes */}
                      <div className="flex flex-col gap-1.5 text-xs text-[#404942]">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={billingSame}
                            onChange={(e) => setBillingSame(e.target.checked)}
                            className="rounded border-[#cbd5ce] text-[#054223] focus:ring-[#054223]"
                          />
                          <span>Billing address is the same as shipping address</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={saveInfo}
                            onChange={(e) => setSaveInfo(e.target.checked)}
                            className="rounded border-[#cbd5ce] text-[#054223] focus:ring-[#054223]"
                          />
                          <span>Save this information for next time</span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-xs sm:text-sm font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <span>Continue to Payment</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  ) : step === 'payment' ? (
                    <div className="flex flex-col gap-4">
                      <h3 className="text-xs font-extrabold text-[#101f16] uppercase tracking-wide">
                        Select Payment Method
                      </h3>

                      <div className="flex flex-col gap-2.5">
                        {/* Option 1: COD */}
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentOption('cod');
                            setOnlinePaymentReviewed(false);
                          }}
                          className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                            paymentOption === 'cod'
                              ? 'border-[#054223] bg-[#f3f8f4] ring-1 ring-[#054223]'
                              : 'border-[#dce6de] bg-white hover:border-[#054223]/50'
                          }`}
                        >
                          <span
                            className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              paymentOption === 'cod'
                                ? 'border-[#054223]'
                                : 'border-[#cbd5ce]'
                            }`}
                          >
                            {paymentOption === 'cod' ? (
                              <span className="w-2 h-2 rounded-full bg-[#054223]" />
                            ) : null}
                          </span>
                          <div className="flex-1">
                            <span className="text-xs sm:text-sm font-extrabold text-[#101f16] block">
                              Cash on Delivery (COD)
                            </span>
                            <span className="text-[11px] text-[#707971] block mt-0.5">
                              Pay in cash upon parcel arrival anywhere in Pakistan
                            </span>
                          </div>
                        </button>

                        {/* Option 2: JazzCash / Easypaisa */}
                        <div
                          className={`rounded-xl border transition-all ${
                            paymentOption === 'wallet'
                              ? 'border-[#054223] bg-[#f3f8f4] ring-1 ring-[#054223]'
                              : 'border-[#dce6de] bg-white hover:border-[#054223]/50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentOption('wallet');
                              if (!walletNumber && phone) setWalletNumber(phone);
                            }}
                            className="w-full flex items-start justify-between gap-3 p-3.5 text-left"
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                  paymentOption === 'wallet'
                                    ? 'border-[#054223]'
                                    : 'border-[#cbd5ce]'
                                }`}
                              >
                                {paymentOption === 'wallet' ? (
                                  <span className="w-2 h-2 rounded-full bg-[#054223]" />
                                ) : null}
                              </span>
                              <div>
                                <span className="text-xs sm:text-sm font-extrabold text-[#101f16] block">
                                  JazzCash / Easypaisa
                                </span>
                                <span className="text-[11px] text-[#707971] block mt-0.5">
                                  Add your number &amp; send order on dedicated online payment step
                                </span>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#054223] bg-white border border-[#cde6d4] px-2 py-0.5 rounded shrink-0">
                              <span>Next Step</span>
                              <ChevronRight className="w-3 h-3" />
                            </span>
                          </button>

                          {paymentOption === 'wallet' ? (
                            <div className="px-3.5 pb-3.5 pt-1 border-t border-[#dce6de] flex flex-col gap-2.5">
                              <label className="text-[11px] font-bold text-[#101f16] flex items-center gap-1.5">
                                <Smartphone className="w-3.5 h-3.5 text-[#054223]" />
                                <span>Add Your JazzCash / Easypaisa Number</span>
                              </label>
                              <input
                                type="tel"
                                value={walletNumber}
                                onChange={(e) => setWalletNumber(e.target.value)}
                                placeholder="03001234567"
                                className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                              />
                              <button
                                type="button"
                                onClick={() => setOnlinePaymentReviewed(true)}
                                className="w-full py-2 px-3 rounded-lg bg-[#149e49] hover:bg-[#0f853c] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                              >
                                <span>
                                  {onlinePaymentReviewed
                                    ? 'Account Instructions Ready (0300-8459112)'
                                    : 'View Wallet Payment Instructions'}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                              {onlinePaymentReviewed ? (
                                <p className="text-[11px] text-[#054223] bg-white border border-[#cde6d4] rounded-lg p-2.5">
                                  Transfer <strong>Rs. {total.toLocaleString()}</strong> to Karar Matab Merchant Wallet <strong>0300-8459112</strong> and proceed to confirm your order.
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </div>

                        {/* Option 3: Bank Transfer */}
                        <div
                          className={`rounded-xl border transition-all ${
                            paymentOption === 'bank'
                              ? 'border-[#054223] bg-[#f3f8f4] ring-1 ring-[#054223]'
                              : 'border-[#dce6de] bg-white hover:border-[#054223]/50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentOption('bank');
                              setOnlinePaymentReviewed(false);
                            }}
                            className="w-full flex items-start justify-between gap-3 p-3.5 text-left"
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                  paymentOption === 'bank'
                                    ? 'border-[#054223]'
                                    : 'border-[#cbd5ce]'
                                }`}
                              >
                                {paymentOption === 'bank' ? (
                                  <span className="w-2 h-2 rounded-full bg-[#054223]" />
                                ) : null}
                              </span>
                              <div>
                                <span className="text-xs sm:text-sm font-extrabold text-[#101f16] block">
                                  Direct Bank Transfer (BFT)
                                </span>
                                <span className="text-[11px] text-[#707971] block mt-0.5">
                                  Meezan Bank Ltd — transfer details shown for confirmation
                                </span>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#054223] bg-white border border-[#cde6d4] px-2 py-0.5 rounded shrink-0">
                              <span>Next Step</span>
                              <ChevronRight className="w-3 h-3" />
                            </span>
                          </button>

                          {paymentOption === 'bank' ? (
                            <div className="px-3.5 pb-3.5 pt-2 border-t border-[#dce6de] text-[11px] text-[#101f16]">
                              <div className="bg-white border border-[#cde6d4] rounded-lg p-2.5 flex items-start gap-2">
                                <Building2 className="w-4 h-4 text-[#054223] shrink-0 mt-0.5" />
                                <div>
                                  <p className="font-extrabold">Meezan Bank Ltd — Karar Matab Dawakhana</p>
                                  <p className="text-[#404942]">Account: 0214-0105911821 · IBAN: PK18MEZN0002140105911821</p>
                                </div>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setStep('shipping')}
                          className="px-4 py-2.5 rounded-lg border border-[#cbd5ce] bg-white hover:bg-[#f3f8f4] text-xs font-bold text-[#101f16]"
                        >
                          &lt; Back
                        </button>
                        <button
                          type="button"
                          onClick={handleContinueToReview}
                          className="flex-1 py-2.5 px-4 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
                        >
                          <span>Continue to Review</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Step 3: Review */
                    <div className="flex flex-col gap-4">
                      <div className="rounded-xl border border-[#dce6de] bg-white p-4 flex items-start justify-between gap-3">
                        <div className="text-xs">
                          <span className="font-bold text-[#707971] block mb-1">
                            Shipping To
                          </span>
                          <p className="font-extrabold text-[#101f16]">
                            {fullName} · {phone}
                          </p>
                          <p className="text-[#404942] mt-0.5">
                            {[addressLine1, addressLine2, city, province, postalCode, country]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep('shipping')}
                          className="text-xs font-extrabold text-[#054223] hover:underline shrink-0"
                        >
                          Edit
                        </button>
                      </div>

                      <div className="rounded-xl border border-[#dce6de] bg-white p-4 flex items-start justify-between gap-3">
                        <div className="text-xs">
                          <span className="font-bold text-[#707971] block mb-1">
                            Payment Method
                          </span>
                          <p className="font-extrabold text-[#101f16]">
                            {paymentMethodLabel}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep('payment')}
                          className="text-xs font-extrabold text-[#054223] hover:underline shrink-0"
                        >
                          Edit
                        </button>
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setStep('payment')}
                          className="px-4 py-2.5 rounded-lg border border-[#cbd5ce] bg-white hover:bg-[#f3f8f4] text-xs font-bold text-[#101f16]"
                        >
                          &lt; Back
                        </button>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={handleConfirmOrder}
                          className="flex-1 py-3 px-4 rounded-lg bg-[#054223] hover:bg-[#032e18] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold shadow-sm tabular-nums"
                        >
                          {isSubmitting
                            ? 'Confirming Order...'
                            : `Confirm Order (Rs. ${total.toLocaleString()})`}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Order Summary */}
                <aside className="lg:col-span-5 rounded-xl border border-[#dce6de] bg-[#f8faf8] p-4 flex flex-col gap-3.5">
                  <h3 className="text-sm font-extrabold text-[#101f16]">
                    Order Summary
                  </h3>

                  <div className="flex flex-col gap-2.5 max-h-48 overflow-y-auto pr-1">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.image ? (
                            <ResilientImage
                              src={item.image}
                              alt={item.title}
                              className="w-11 h-11 object-contain bg-white border border-[#e3ece5] rounded-lg p-1 shrink-0"
                              fallbackLabel={item.title}
                            />
                          ) : null}
                          <div className="min-w-0">
                            <span className="font-bold text-[#101f16] block truncate">
                              {item.title}
                            </span>
                            <span className="text-[11px] text-[#707971] block truncate">
                              {item.packSize ? `${item.packSize} · ` : ''}
                              Qty: {item.quantity}
                            </span>
                          </div>
                        </div>
                        <span className="font-extrabold text-[#101f16] tabular-nums shrink-0">
                          Rs. {(item.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Coupon Code Input */}
                  <div className="border-t border-[#dce6de] pt-3 flex flex-col gap-1.5">
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        placeholder="Promo / Coupon (HIKMAT10)"
                        className="flex-1 px-2.5 py-1.5 rounded-md border border-[#cbd5ce] bg-white text-[11px] uppercase focus:outline-none focus:border-[#054223]"
                      />
                      {appliedCoupon ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setPromoCode('');
                            setPromoMsg(null);
                            setPromoErr(false);
                          }}
                          className="px-2.5 py-1.5 rounded-md border border-[#cbd5ce] bg-white text-[11px] font-bold text-[#101f16]"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="px-3 py-1.5 rounded-md bg-[#054223] text-white text-[11px] font-bold"
                        >
                          Apply
                        </button>
                      )}
                    </div>
                    {promoMsg ? (
                      <p
                        className={`text-[11px] font-bold ${
                          promoErr ? 'text-[#ba1a1a]' : 'text-[#054223]'
                        }`}
                      >
                        {promoMsg}
                      </p>
                    ) : null}
                  </div>

                  <div className="border-t border-[#dce6de] pt-3 flex flex-col gap-1.5 text-xs tabular-nums">
                    <div className="flex justify-between text-[#404942]">
                      <span>Subtotal</span>
                      <span>Rs. {subtotal.toLocaleString()}</span>
                    </div>
                    {discount > 0 ? (
                      <div className="flex justify-between text-[#054223] font-bold">
                        <span>Discount ({appliedCoupon?.code})</span>
                        <span>- Rs. {discount.toLocaleString()}</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between text-[#404942]">
                      <span>Shipping ({shippingLabel})</span>
                      <span className="font-bold text-[#054223]">
                        {shippingFee === 0 ? 'FREE' : `Rs. ${shippingFee}`}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-[#101f16] pt-2 border-t border-[#dce6de]">
                      <span>Total</span>
                      <span>Rs. {total.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#dce6de] text-center text-[10px] font-bold text-[#404942]">
                    <div className="flex flex-col items-center gap-1">
                      <ShieldCheck className="w-4 h-4 text-[#054223]" />
                      <span>Secure Checkout</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <Truck className="w-4 h-4 text-[#054223]" />
                      <span>Free Shipping</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <RefreshCw className="w-4 h-4 text-[#054223]" />
                      <span>Easy Returns</span>
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
