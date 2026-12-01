import React, { useEffect, useState } from 'react';
import {
  Lock,
  LogIn,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
  UserPlus,
} from 'lucide-react';
import { FormInput } from '../components/FormInput';
import { PageBanner } from '../components/PageBanner';
import { ResilientImage } from '../components/ResilientImage';
import {
  PAKISTAN_CITIES,
  submitOrderToSupabase,
  validatePhone,
} from '../services/api';
import {
  CartItem,
  CustomerAddress,
  CustomerProfile,
  OrderReceipt,
} from '../types';

interface CheckoutPageProps {
  items: CartItem[];
  isSignedIn: boolean;
  customerProfile?: CustomerProfile;
  defaultAddress?: CustomerAddress | null;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onOrderConfirmed: (receipt: OrderReceipt) => void;
  onGoToSignup: () => void;
  onGoToLogin: () => void;
  onBackHome: () => void;
}

const FREE_DELIVERY_THRESHOLD = 2000;
const STANDARD_DELIVERY_FEE = 200;

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  items,
  isSignedIn,
  customerProfile,
  defaultAddress,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderConfirmed,
  onGoToSignup,
  onGoToLogin,
  onBackHome,
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoMsg, setPromoMsg] = useState('');

  const [customerName, setCustomerName] = useState(
    defaultAddress?.recipientName || customerProfile?.fullName || ''
  );
  const [phone, setPhone] = useState(
    defaultAddress?.phone || customerProfile?.phone || ''
  );
  const [city, setCity] = useState(
    defaultAddress?.city || customerProfile?.city || 'Lahore'
  );
  const [address, setAddress] = useState(defaultAddress?.streetAddress ?? '');
  const [paymentMethod, setPaymentMethod] = useState<
    'Cash on Delivery (COD)' | 'JazzCash' | 'EasyPaisa' | 'Card on Delivery'
  >('Cash on Delivery (COD)');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    setCustomerName(
      (prev) =>
        prev ||
        defaultAddress?.recipientName ||
        customerProfile?.fullName ||
        ''
    );
    setPhone(
      (prev) => prev || defaultAddress?.phone || customerProfile?.phone || ''
    );
    if (defaultAddress?.city) {
      setCity(defaultAddress.city);
    } else if (customerProfile?.city) {
      setCity(customerProfile.city);
    }
    if (defaultAddress?.streetAddress) {
      setAddress((prev) => prev || defaultAddress.streetAddress);
    }
  }, [isSignedIn, defaultAddress, customerProfile]);

  const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
  const discount = promoApplied ? Math.round(subtotal * 0.1) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const deliveryFee =
    items.length === 0 || discountedSubtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_FEE;
  const total = discountedSubtotal + deliveryFee;

  const nameError = !customerName.trim() ? 'Full name is required.' : null;
  const phoneError = validatePhone(phone);
  const addressError = !address.trim()
    ? 'Street address and landmark are required.'
    : address.trim().length < 8
      ? 'Please enter a complete street address.'
      : null;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (code === 'HIKMAT10' || code === 'MATAB10') {
      setPromoApplied(true);
      setPromoMsg('Code HIKMAT10 applied (10% discount).');
    } else {
      setPromoMsg('Use code HIKMAT10 for 10% off your order.');
    }
  };

  const handleFillSavedAddress = () => {
    if (!defaultAddress) return;
    setCustomerName(defaultAddress.recipientName);
    setPhone(defaultAddress.phone);
    setCity(defaultAddress.city);
    setAddress(defaultAddress.streetAddress);
    setFormError(null);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    setTouched({ customerName: true, phone: true, address: true });

    if (nameError || phoneError || addressError) {
      setFormError('Please review the highlighted delivery fields.');
      return;
    }

    const newReceipt: OrderReceipt = {
      orderId: `KM-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: customerName.trim(),
      phone: phone.trim(),
      city,
      address: address.trim(),
      paymentMethod,
      items: [...items],
      subtotal,
      deliveryFee,
      discount,
      total,
      createdAt: new Date().toLocaleString(),
      status: 'Awaiting Confirmation',
    };

    setIsSubmitting(true);
    try {
      const res = await submitOrderToSupabase(newReceipt);
      if (res.error) {
        setFormError(res.error);
        return;
      }
      onClearCart();
      onOrderConfirmed(newReceipt);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-white flex-1">
      <PageBanner
        title="Your Herbal Basket & Checkout"
        subtitle="Review your items and enter Cash on Delivery or digital payment details"
        breadcrumbs={[{ label: 'Basket & Checkout' }]}
        onBackHome={onBackHome}
        backLabel="Continue Shopping"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-10 text-center flex flex-col items-center gap-3">
            <ShoppingCart className="w-10 h-10 text-[#0b4a26]" />
            <h2 className="text-lg font-extrabold text-[#101f16]">
              Your basket is currently empty
            </h2>
            <p className="text-xs sm:text-sm text-[#404942] max-w-md">
              Browse our classical Unani formulations, bundle deals, or custom 3-item baskets to get started.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="px-5 py-2.5 rounded-md bg-[#0b4a26] text-white text-xs font-bold"
            >
              Browse Remedies
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Items Table */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="bg-[#e3f1e6] border border-[#b7d3ba] rounded-xl p-3.5 flex items-center gap-2.5 text-xs font-bold text-[#0b4a26]">
                <Truck className="w-4 h-4 shrink-0" />
                {deliveryFee === 0 ? (
                  <span>You unlocked Free Nationwide Delivery!</span>
                ) : (
                  <span className="tabular-nums">
                    Add Rs.{' '}
                    {(
                      FREE_DELIVERY_THRESHOLD - discountedSubtotal
                    ).toLocaleString()}{' '}
                    more for Free Delivery
                  </span>
                )}
              </div>

              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 p-4 rounded-xl border border-[#dce6de] bg-white"
                >
                  {item.image ? (
                    <ResilientImage
                      src={item.image}
                      alt={item.title}
                      className="w-16 h-16 object-cover rounded-lg shrink-0"
                      fallbackLabel={item.title}
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-[#e3f1e6] text-[#0b4a26] flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-5 h-5" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h2 className="text-sm font-extrabold text-[#101f16] truncate">
                      {item.title}
                    </h2>
                    {item.packSize ? (
                      <span className="text-xs text-[#707971] block truncate">
                        {item.packSize}
                      </span>
                    ) : null}
                    <span className="text-xs font-extrabold text-[#0b4a26] tabular-nums block mt-1">
                      Rs. {(item.price * item.quantity).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center border border-[#cbd5ce] rounded-md bg-[#f8faf8]">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.title}`}
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        className="p-2 text-[#0b4a26] hover:bg-[#e3f1e6]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.title}`}
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        className="p-2 text-[#0b4a26] hover:bg-[#e3f1e6]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${item.title}`}
                      onClick={() => onRemoveItem(item.id)}
                      className="p-1.5 text-[#707971] hover:text-[#e12729]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Right Delivery & Totals Form (Guest Checkout Supported) */}
            <div className="lg:col-span-5 rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-5 sm:p-6 flex flex-col gap-4">
              {!isSignedIn ? (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#dce6de] text-[11px]">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e3f1e6] text-[#0b4a26] font-bold">
                    <Lock className="w-3 h-3" />
                    <span>Guest Checkout (No Account Needed)</span>
                  </span>
                  <div className="flex items-center gap-2 font-bold text-[#0b4a26]">
                    <button
                      type="button"
                      onClick={onGoToLogin}
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <LogIn className="w-3 h-3" />
                      <span>Sign In</span>
                    </button>
                    <span className="text-[#cbd5ce]">|</span>
                    <button
                      type="button"
                      onClick={onGoToSignup}
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>Sign Up</span>
                    </button>
                  </div>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#101f16]">
                  Delivery &amp; Payment Details
                </h2>
                {defaultAddress ? (
                  <button
                    type="button"
                    onClick={handleFillSavedAddress}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b4a26] hover:underline"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Use Saved Address</span>
                  </button>
                ) : null}
              </div>

              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (HIKMAT10)"
                  className="flex-1 px-3 py-2 rounded-md border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#0b4a26]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-md bg-[#0b4a26] text-white text-xs font-bold"
                >
                  Apply
                </button>
              </form>
              {promoMsg ? (
                <p className="text-xs font-semibold text-[#0b4a26] -mt-2">
                  {promoMsg}
                </p>
              ) : null}

              {formError ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#fff2f2] border border-[#f5c2c2] px-3 py-2 text-xs font-semibold text-[#ba1a1a]"
                >
                  {formError}
                </div>
              ) : null}

              <form
                onSubmit={handlePlaceOrder}
                noValidate
                className="flex flex-col gap-3 border-t border-[#dce6de] pt-3"
              >
                <FormInput
                  id="checkout-name"
                  label="Full Name"
                  required
                  value={customerName}
                  onChange={setCustomerName}
                  onBlur={() =>
                    setTouched((t) => ({ ...t, customerName: true }))
                  }
                  placeholder="Recipient full name"
                  error={touched.customerName ? nameError : null}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormInput
                    id="checkout-phone"
                    label="Mobile Phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={setPhone}
                    onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                    placeholder="0300-1234567"
                    error={touched.phone ? phoneError : null}
                  />

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="checkout-city"
                      className="text-xs font-bold text-[#101f16]"
                    >
                      City
                    </label>
                    <select
                      id="checkout-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-sm text-[#101f16] focus:outline-none focus:border-[#0b4a26]"
                    >
                      {PAKISTAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="checkout-address"
                    className="text-xs font-bold text-[#101f16] flex items-center gap-1"
                  >
                    <span>Street Address &amp; Landmark</span>
                    <span className="text-[#ba1a1a]" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, address: true }))}
                    placeholder="House #, Street, Sector / Colony"
                    aria-invalid={
                      touched.address && addressError ? 'true' : 'false'
                    }
                    className={`w-full px-3.5 py-2 rounded-lg bg-white text-sm border focus:outline-none ${
                      touched.address && addressError
                        ? 'border-[#ba1a1a]'
                        : 'border-[#cbd5ce] focus:border-[#0b4a26]'
                    }`}
                  />
                  {touched.address && addressError ? (
                    <p className="text-xs font-semibold text-[#ba1a1a]">
                      {addressError}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="checkout-payment"
                    className="text-xs font-bold text-[#101f16]"
                  >
                    Payment Method
                  </label>
                  <select
                    id="checkout-payment"
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(
                        e.target.value as
                          | 'Cash on Delivery (COD)'
                          | 'JazzCash'
                          | 'EasyPaisa'
                          | 'Card on Delivery'
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-sm font-semibold focus:outline-none focus:border-[#0b4a26]"
                  >
                    <option>Cash on Delivery (COD)</option>
                    <option>JazzCash</option>
                    <option>EasyPaisa</option>
                    <option>Card on Delivery</option>
                  </select>
                </div>

                <div className="border-t border-[#dce6de] pt-3 flex flex-col gap-1.5 text-xs tabular-nums">
                  <div className="flex justify-between text-[#404942]">
                    <span>Subtotal</span>
                    <span>Rs. {subtotal.toLocaleString()}</span>
                  </div>
                  {discount > 0 ? (
                    <div className="flex justify-between text-[#0b4a26] font-bold">
                      <span>Promo Discount</span>
                      <span>- Rs. {discount.toLocaleString()}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-[#404942]">
                    <span>Delivery Fee</span>
                    <span className="font-bold text-[#0b4a26]">
                      {deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#101f16] pt-1.5 border-t border-[#dce6de]">
                    <span>Total Payable</span>
                    <span>Rs. {total.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-md bg-[#f6c431] hover:bg-[#ffdb66] disabled:opacity-60 text-[#101f16] text-sm font-extrabold transition-colors shadow-xs"
                >
                  {isSubmitting
                    ? 'Confirming Order...'
                    : `Review & Confirm Order (Rs. ${total.toLocaleString()})`}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
