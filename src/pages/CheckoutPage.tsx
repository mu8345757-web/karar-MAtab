import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Globe,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';
import { FormInput } from '../components/FormInput';
import { PageBanner } from '../components/PageBanner';
import {
  PAYMENT_GATEWAY_LABELS,
  PaymentGatewaySelector,
  PaymentSelectionValue,
  convertPkr,
} from '../components/PaymentGatewaySelector';
import { ResilientImage } from '../components/ResilientImage';
import {
  PAKISTAN_CITIES,
  submitOrderToSupabase,
  validatePhone,
} from '../services/api';
import {
  COUNTRIES_AND_PROVINCES,
  PROVINCE_CITY_MAP,
  calculateAvailableShippingOptions,
  computeCartWeightGrams,
  fetchShippingConfigFromSupabase,
  formatWeight,
  generateTrackingNumber,
  loadShippingConfig,
  upsertShipmentForOrder,
  validateShippingQuoteOnServer,
} from '../services/shippingService';
import { validateAndApplyCoupon } from '../services/storeExtras';
import {
  INTEGRATION_UNAVAILABLE_MESSAGE,
  useOptionalIntegrations,
} from '../services/integrationsConfig';
import {
  CartItem,
  CouponCode,
  CustomerAddress,
  CustomerProfile,
  OrderReceipt,
  Product,
  ShippingConfig,
  ShippingMethodType,
} from '../types';

interface CheckoutPageProps {
  items: CartItem[];
  catalogProducts?: Product[];
  isSignedIn: boolean;
  customerProfile?: CustomerProfile;
  defaultAddress?: CustomerAddress | null;
  savedAddresses?: CustomerAddress[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onOrderConfirmed: (receipt: OrderReceipt) => void;
  onGoToSignup: () => void;
  onGoToLogin: () => void;
  onBackHome: () => void;
}

const TAX_RATE_PERCENT = 5;
const WHATSAPP_ORDER_URL = 'https://wa.me/9230011162822';

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  items,
  catalogProducts = [],
  isSignedIn,
  customerProfile,
  defaultAddress,
  savedAddresses = [],
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderConfirmed,
  onGoToSignup,
  onGoToLogin,
  onBackHome,
}) => {
  const [shippingConfig, setShippingConfig] = useState<ShippingConfig>(() =>
    loadShippingConfig()
  );
  const [promoInput, setPromoInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);
  const [promoMsg, setPromoMsg] = useState('');
  const [promoError, setPromoError] = useState(false);

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    defaultAddress?.id ?? null
  );
  const [customerName, setCustomerName] = useState(
    defaultAddress?.recipientName || customerProfile?.fullName || ''
  );
  const [customerEmail, setCustomerEmail] = useState(
    customerProfile?.email || ''
  );
  const [phone, setPhone] = useState(
    defaultAddress?.phone || customerProfile?.phone || ''
  );
  const [country, setCountry] = useState('Pakistan');
  const [province, setProvince] = useState('Punjab');
  const [city, setCity] = useState(
    defaultAddress?.city || customerProfile?.city || 'Lahore'
  );
  const [address, setAddress] = useState(defaultAddress?.streetAddress ?? '');
  const [orderNotes, setOrderNotes] = useState('');
  const [selectedMethodType, setSelectedMethodType] =
    useState<ShippingMethodType>('city_based');
  const [selectedPickupId, setSelectedPickupId] = useState<string>('');

  // Billing Information
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [billingName, setBillingName] = useState('');
  const [billingPhone, setBillingPhone] = useState('');
  const [billingCity, setBillingCity] = useState('Lahore');
  const [billingAddress, setBillingAddress] = useState('');

  const [paymentSelection, setPaymentSelection] =
    useState<PaymentSelectionValue>({
      gateway: 'cod',
      referenceId: '',
      currency: 'PKR',
    });
  const { status: integrations } = useOptionalIntegrations();
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void fetchShippingConfigFromSupabase().then((cfg) => setShippingConfig(cfg));
    const onConfigUpdate = () => setShippingConfig(loadShippingConfig());
    window.addEventListener('karar:shipping-config-updated', onConfigUpdate);
    return () => {
      window.removeEventListener('karar:shipping-config-updated', onConfigUpdate);
    };
  }, []);

  const availableProvinces = useMemo(
    () => COUNTRIES_AND_PROVINCES[country] || ['Punjab'],
    [country]
  );

  const availableCities = useMemo(() => {
    const base = PROVINCE_CITY_MAP[province] || PAKISTAN_CITIES;
    const customForCountry = shippingConfig.cityRates
      .filter(
        (r) =>
          r.active &&
          r.country.toLowerCase() === country.toLowerCase() &&
          (!r.province || r.province.toLowerCase() === province.toLowerCase())
      )
      .map((r) => r.city);
    return Array.from(new Set([...base, ...customForCountry]));
  }, [country, province, shippingConfig.cityRates]);

  useEffect(() => {
    if (!availableProvinces.includes(province)) {
      setProvince(availableProvinces[0]);
    }
  }, [availableProvinces, province]);

  useEffect(() => {
    if (availableCities.length > 0 && !availableCities.includes(city)) {
      setCity(availableCities[0]);
    }
  }, [availableCities, city]);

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
    if (customerProfile?.email) {
      setCustomerEmail((prev) => prev || customerProfile.email);
    }
    if (defaultAddress?.streetAddress) {
      setAddress((prev) => prev || defaultAddress.streetAddress);
    }
  }, [isSignedIn, defaultAddress, customerProfile]);

  const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
  const discount = appliedCoupon
    ? appliedCoupon.discountType === 'percent'
      ? Math.round((subtotal * appliedCoupon.value) / 100)
      : Math.min(subtotal, appliedCoupon.value)
    : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const totalWeightGrams = useMemo(
    () =>
      computeCartWeightGrams(
        items,
        catalogProducts,
        shippingConfig.defaultItemWeightGrams
      ),
    [items, catalogProducts, shippingConfig.defaultItemWeightGrams]
  );

  const shippingCalc = useMemo(
    () =>
      calculateAvailableShippingOptions({
        country,
        province,
        city,
        subtotalAfterDiscount: discountedSubtotal,
        totalWeightGrams,
        config: shippingConfig,
      }),
    [country, province, city, discountedSubtotal, totalWeightGrams, shippingConfig]
  );

  // Auto-select best eligible shipping method whenever options change
  useEffect(() => {
    const eligible = shippingCalc.options.filter((o) => o.eligible);
    if (eligible.length === 0) return;
    const stillValid = eligible.some((o) => o.methodType === selectedMethodType);
    if (!stillValid) {
      const freeOpt = eligible.find((o) => o.methodType === 'free_shipping');
      const cityOpt = eligible.find((o) => o.methodType === 'city_based');
      setSelectedMethodType((freeOpt || cityOpt || eligible[0]).methodType);
    }
  }, [shippingCalc.options, selectedMethodType]);

  const selectedShippingOption = useMemo(
    () =>
      shippingCalc.options.find(
        (o) => o.methodType === selectedMethodType && o.eligible
      ) || shippingCalc.options.find((o) => o.eligible) || null,
    [shippingCalc.options, selectedMethodType]
  );

  useEffect(() => {
    if (
      selectedShippingOption?.methodType === 'local_pickup' &&
      selectedShippingOption.pickupLocations &&
      selectedShippingOption.pickupLocations.length > 0
    ) {
      const valid = selectedShippingOption.pickupLocations.some(
        (p) => p.id === selectedPickupId
      );
      if (!valid) {
        setSelectedPickupId(selectedShippingOption.pickupLocations[0].id);
      }
    }
  }, [selectedShippingOption, selectedPickupId]);

  const selectedPickupLocation = useMemo(
    () =>
      selectedShippingOption?.pickupLocations?.find(
        (p) => p.id === selectedPickupId
      ) || null,
    [selectedShippingOption, selectedPickupId]
  );

  const tax = Math.round((discountedSubtotal * TAX_RATE_PERCENT) / 100);
  const deliveryFee =
    items.length === 0 ? 0 : (selectedShippingOption?.cost ?? 0);
  const total = discountedSubtotal + tax + deliveryFee;
  const freeThreshold = shippingCalc.freeShippingThreshold || 0;

  const nameError = !customerName.trim() ? 'Full name is required.' : null;
  const emailError =
    customerEmail.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail.trim())
      ? 'Please enter a valid email address.'
      : null;
  const phoneError = validatePhone(phone);
  const addressError = !address.trim()
    ? 'Street address and landmark are required.'
    : address.trim().length < 8
      ? 'Please enter a complete street address.'
      : null;
  const billingError = !sameAsShipping
    ? !billingName.trim() || !billingAddress.trim() || billingAddress.trim().length < 6
      ? 'Please complete the billing name and address.'
      : null
    : null;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateAndApplyCoupon(promoInput, subtotal);
    if (res.valid && res.coupon) {
      setAppliedCoupon(res.coupon);
      setPromoError(false);
      setPromoMsg(res.message);
    } else {
      setAppliedCoupon(null);
      setPromoError(true);
      setPromoMsg(res.message);
    }
  };

  const handleRemovePromo = () => {
    setAppliedCoupon(null);
    setPromoInput('');
    setPromoMsg('');
    setPromoError(false);
  };

  const handleSelectSavedAddress = (addr: CustomerAddress) => {
    setSelectedAddressId(addr.id);
    setCustomerName(addr.recipientName);
    setPhone(addr.phone);
    setCity(addr.city);
    setAddress(addr.streetAddress);
    setFormError(null);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    setTouched({
      customerName: true,
      customerEmail: true,
      phone: true,
      address: true,
    });

    if (nameError || emailError || phoneError || addressError || billingError) {
      setFormError(
        billingError || 'Please review the highlighted delivery fields.'
      );
      return;
    }

    if (
      (paymentSelection.gateway === 'stripe' && !integrations.stripe) ||
      (paymentSelection.gateway === 'paypal' && !integrations.paypal)
    ) {
      setFormError(INTEGRATION_UNAVAILABLE_MESSAGE);
      return;
    }

    const effectiveEmail =
      customerEmail.trim().toLowerCase() ||
      (customerProfile?.email
        ? customerProfile.email.trim().toLowerCase()
        : undefined);

    const activePaymentLabel =
      PAYMENT_GATEWAY_LABELS[paymentSelection.gateway];

    setIsSubmitting(true);
    try {
      // Server-side shipping price validation to prevent double-charging or fee tampering
      const quote = await validateShippingQuoteOnServer({
        country,
        province,
        city,
        methodType: selectedShippingOption?.methodType || 'city_based',
        subtotalAfterDiscount: discountedSubtotal,
        totalWeightGrams,
        config: shippingConfig,
      });

      if (!quote.verified) {
        setFormError(
          quote.error || 'Selected shipping method is unavailable for your location.'
        );
        return;
      }

      const verifiedDeliveryFee = quote.cost;
      const verifiedTotal = discountedSubtotal + tax + verifiedDeliveryFee;
      const verifiedConverted =
        paymentSelection.currency === 'PKR'
          ? undefined
          : convertPkr(verifiedTotal, paymentSelection.currency);

      const newOrderId = `KM-${Math.floor(1000 + Math.random() * 9000)}`;
      const trackingNumber = generateTrackingNumber(newOrderId);
      const isPickup = selectedShippingOption?.methodType === 'local_pickup';

      const newReceipt: OrderReceipt = {
        orderId: newOrderId,
        customerName: customerName.trim(),
        customerEmail: effectiveEmail,
        phone: phone.trim(),
        country,
        province,
        city,
        address: isPickup && selectedPickupLocation
          ? `Local Pickup: ${selectedPickupLocation.name} — ${selectedPickupLocation.address}`
          : address.trim(),
        paymentMethod: activePaymentLabel,
        paymentGateway: paymentSelection.gateway,
        paymentStatus:
          paymentSelection.gateway === 'cod'
            ? 'pending'
            : 'awaiting_verification',
        paymentReference: paymentSelection.referenceId.trim() || undefined,
        paymentCurrency: paymentSelection.currency,
        convertedAmount: verifiedConverted,
        items: [...items],
        subtotal,
        tax,
        deliveryFee: verifiedDeliveryFee,
        shippingMethodType: selectedShippingOption?.methodType || 'city_based',
        shippingMethodName: quote.methodName,
        shippingZoneName: quote.matchedZoneName,
        pickupLocationId: isPickup ? selectedPickupLocation?.id : undefined,
        pickupLocationName: isPickup ? selectedPickupLocation?.name : undefined,
        totalWeightGrams,
        trackingNumber,
        courierName: isPickup ? 'Branch Pickup Counter' : 'Karar Express / Pending',
        estimatedDeliveryDate: quote.estimatedDeliveryDate,
        estimatedDaysLabel: quote.estimatedDaysLabel,
        discount,
        couponCode: appliedCoupon?.code,
        orderNotes: orderNotes.trim() || undefined,
        billingInfo: sameAsShipping
          ? {
              name: customerName.trim(),
              phone: phone.trim(),
              city,
              address: address.trim(),
            }
          : {
              name: billingName.trim(),
              phone: billingPhone.trim() || phone.trim(),
              city: billingCity,
              address: billingAddress.trim(),
            },
        isGuest: !isSignedIn,
        total: verifiedTotal,
        createdAt: new Date().toLocaleString(),
        status: 'Order Confirmed',
      };

      const res = await submitOrderToSupabase(newReceipt);
      if (res.error) {
        setFormError(res.error);
        return;
      }
      upsertShipmentForOrder(newReceipt);
      onClearCart();
      onOrderConfirmed(newReceipt);
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappSummaryHref = `${WHATSAPP_ORDER_URL}?text=${encodeURIComponent(
    `Assalam-o-Alaikum Karar Matab! I would like to order:\n${items
      .map((i) => `• ${i.title} x${i.quantity} (Rs. ${(i.price * i.quantity).toLocaleString()})`)
      .join('\n')}\nTotal: Rs. ${total.toLocaleString()}\nPayment: ${
      PAYMENT_GATEWAY_LABELS[paymentSelection.gateway]
    }${
      paymentSelection.referenceId ? ` (Ref: ${paymentSelection.referenceId})` : ''
    }${
      customerName ? `\nName: ${customerName}` : ''
    }${phone ? `\nPhone: ${phone}` : ''}${
      address ? `\nAddress: ${address}, ${city}` : ''
    }`
  )}`;

  return (
    <div className="w-full bg-white flex-1">
      <PageBanner
        title="Your Herbal Basket & Checkout"
        subtitle="Review your items and choose Cash on Delivery, JazzCash, Easypaisa, or Bank Transfer"
        breadcrumbs={[{ label: 'Basket & Checkout' }]}
        onBackHome={onBackHome}
        backLabel="Continue Shopping"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-10 text-center flex flex-col items-center gap-3">
            <ShoppingCart className="w-10 h-10 text-[#054223]" />
            <h2 className="text-lg font-extrabold text-[#101f16]">
              Your basket is currently empty
            </h2>
            <p className="text-xs sm:text-sm text-[#404942] max-w-md">
              Browse our classical Unani formulations, bundle deals, or custom 3-item baskets to get started.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="px-5 py-2.5 rounded-md bg-[#054223] text-white text-xs font-bold"
            >
              Browse Remedies
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Items Table */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="bg-[#e3f1e6] border border-[#b7d3ba] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#054223]">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 shrink-0" />
                  {deliveryFee === 0 ? (
                    <span>
                      {selectedShippingOption?.methodType === 'local_pickup'
                        ? 'Local Pickup selected — Rs. 0 Shipping!'
                        : 'You unlocked Free Shipping!'}
                    </span>
                  ) : freeThreshold > 0 && discountedSubtotal < freeThreshold ? (
                    <span className="tabular-nums">
                      Add Rs.{' '}
                      {(freeThreshold - discountedSubtotal).toLocaleString()} more
                      for Free Shipping
                    </span>
                  ) : (
                    <span>
                      Shipping Zone: {shippingCalc.matchedZone?.name || 'Nationwide'}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-white text-[#054223] border border-[#b7d3ba] tabular-nums">
                  Parcel Weight: {formatWeight(totalWeightGrams)}
                </span>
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
                    <div className="w-16 h-16 rounded-lg bg-[#e3f1e6] text-[#054223] flex items-center justify-center shrink-0">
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
                    <span className="text-xs font-extrabold text-[#054223] tabular-nums block mt-1">
                      Rs. {(item.price * item.quantity).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center border border-[#cbd5ce] rounded-md bg-[#f8faf8]">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.title}`}
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        className="p-2 text-[#054223] hover:bg-[#e3f1e6]"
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
                        className="p-2 text-[#054223] hover:bg-[#e3f1e6]"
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
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e3f1e6] text-[#054223] font-bold">
                    <Lock className="w-3 h-3" />
                    <span>Guest Checkout (No Account Needed)</span>
                  </span>
                  <div className="flex items-center gap-2 font-bold text-[#054223]">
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
              </div>

              {/* Multiple Saved Shipping Addresses */}
              {isSignedIn && savedAddresses.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-[#404942] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#054223]" />
                    <span>Select Shipping Address ({savedAddresses.length})</span>
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {savedAddresses.map((addr) => {
                      const active = selectedAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => handleSelectSavedAddress(addr)}
                          className={`text-left p-2.5 rounded-xl border transition-all text-[11px] ${
                            active
                              ? 'border-[#054223] bg-[#eaf6ef] text-[#054223]'
                              : 'border-[#dce6de] bg-white hover:border-[#96c4a4] text-[#404942]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-extrabold">
                            <span>{addr.label} — {addr.recipientName}</span>
                            {addr.isDefault ? (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#054223] text-white">
                                Default
                              </span>
                            ) : null}
                          </div>
                          <p className="truncate mt-0.5">
                            {addr.streetAddress}, {addr.city} · {addr.phone}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Coupon code (HIKMAT10 / SHIFA300)"
                  className="flex-1 px-3 py-2 rounded-md border border-[#cbd5ce] bg-white text-xs uppercase focus:outline-none focus:border-[#054223]"
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    className="px-3 py-2 rounded-md border border-[#cbd5ce] bg-white text-xs font-bold text-[#101f16] inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-md bg-[#054223] text-white text-xs font-bold"
                  >
                    Apply
                  </button>
                )}
              </form>
              {promoMsg ? (
                <p
                  className={`text-xs font-semibold -mt-2 ${
                    promoError ? 'text-[#ba1a1a]' : 'text-[#054223]'
                  }`}
                >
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

                <FormInput
                  id="checkout-email"
                  label="Email Address (for order receipt & tracking)"
                  type="email"
                  value={customerEmail}
                  onChange={setCustomerEmail}
                  onBlur={() =>
                    setTouched((t) => ({ ...t, customerEmail: true }))
                  }
                  placeholder="you@example.com"
                  error={touched.customerEmail ? emailError : null}
                />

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

                {/* Country, Province & City Selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="checkout-country"
                      className="text-xs font-bold text-[#101f16]"
                    >
                      Country
                    </label>
                    <select
                      id="checkout-country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-xs font-semibold text-[#101f16] focus:outline-none focus:border-[#054223]"
                    >
                      {Object.keys(COUNTRIES_AND_PROVINCES).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="checkout-province"
                      className="text-xs font-bold text-[#101f16]"
                    >
                      Province / State
                    </label>
                    <select
                      id="checkout-province"
                      value={province}
                      onChange={(e) => setProvince(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-xs font-semibold text-[#101f16] focus:outline-none focus:border-[#054223]"
                    >
                      {availableProvinces.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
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
                      className="w-full px-3 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-xs font-semibold text-[#101f16] focus:outline-none focus:border-[#054223]"
                    >
                      {availableCities.map((c) => (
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
                    <span>Complete Street Address &amp; Landmark</span>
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
                    placeholder="House #, Street, Sector / Colony, Near Landmark"
                    aria-invalid={
                      touched.address && addressError ? 'true' : 'false'
                    }
                    className={`w-full px-3.5 py-2 rounded-lg bg-white text-sm border focus:outline-none ${
                      touched.address && addressError
                        ? 'border-[#ba1a1a]'
                        : 'border-[#cbd5ce] focus:border-[#054223]'
                    }`}
                  />
                  {touched.address && addressError ? (
                    <p className="text-xs font-semibold text-[#ba1a1a]">
                      {addressError}
                    </p>
                  ) : null}
                </div>

                {/* Dynamic Shipping Method Selector (All 5 Methods + Zone Filtering) */}
                <div className="rounded-xl border border-[#dce6de] bg-white p-3.5 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#101f16] flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-[#054223]" />
                      <span>Select Shipping Method</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e3f4ec] text-[#054223]">
                      <Globe className="w-3 h-3" />
                      <span>{shippingCalc.matchedZone?.name || 'Nationwide'}</span>
                    </span>
                  </div>

                  {shippingCalc.options.length === 0 ? (
                    <p className="text-xs text-[#ba1a1a] font-semibold">
                      No shipping methods are currently active for this location.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {shippingCalc.options.map((opt) => {
                        const selected =
                          selectedShippingOption?.methodType === opt.methodType &&
                          opt.eligible;
                        return (
                          <label
                            key={opt.methodType}
                            className={`flex items-start justify-between gap-3 p-2.5 rounded-xl border transition-all text-xs ${
                              !opt.eligible
                                ? 'border-[#e5ece7] bg-[#f8faf8] opacity-65 cursor-not-allowed'
                                : selected
                                ? 'border-[#054223] bg-[#edf8f1] cursor-pointer'
                                : 'border-[#dce6de] bg-white hover:border-[#96c4a4] cursor-pointer'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <input
                                type="radio"
                                name="shipping_method"
                                checked={selected}
                                disabled={!opt.eligible}
                                onChange={() => setSelectedMethodType(opt.methodType)}
                                className="mt-0.5 text-[#054223] focus:ring-[#054223]"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 font-extrabold text-[#101f16]">
                                  <span>{opt.name}</span>
                                  {opt.badge ? (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#f4faf6] border border-[#cbe8dc] text-[#054223]">
                                      {opt.badge}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="text-[11px] text-[#55665c] mt-0.5">
                                  {opt.eligible
                                    ? opt.description
                                    : opt.ineligibleReason || opt.description}
                                </p>
                                {opt.eligible ? (
                                  <p className="text-[10px] font-bold text-[#054223] mt-0.5 inline-flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    <span>
                                      Est. {opt.estimatedDeliveryDate} ({opt.estimatedDaysLabel})
                                    </span>
                                  </p>
                                ) : null}
                              </div>
                            </div>
                            <span className="font-extrabold text-xs text-[#054223] tabular-nums shrink-0">
                              {!opt.eligible
                                ? 'Locked'
                                : opt.cost === 0
                                ? 'FREE'
                                : `Rs. ${opt.cost.toLocaleString()}`}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {/* Local Pickup Branch Picker */}
                  {selectedShippingOption?.methodType === 'local_pickup' &&
                  selectedShippingOption.pickupLocations &&
                  selectedShippingOption.pickupLocations.length > 0 ? (
                    <div className="border-t border-[#e5ece7] pt-2.5 flex flex-col gap-1.5">
                      <span className="text-[11px] font-extrabold text-[#054223] flex items-center gap-1">
                        <Store className="w-3.5 h-3.5" />
                        <span>Choose Pickup Branch (Rs. 0 Shipping)</span>
                      </span>
                      {selectedShippingOption.pickupLocations.map((loc) => (
                        <label
                          key={loc.id}
                          className={`flex items-start gap-2 p-2 rounded-lg border text-[11px] cursor-pointer ${
                            selectedPickupId === loc.id
                              ? 'border-[#054223] bg-[#f4faf6]'
                              : 'border-[#dce6de] bg-white'
                          }`}
                        >
                          <input
                            type="radio"
                            name="pickup_branch"
                            checked={selectedPickupId === loc.id}
                            onChange={() => setSelectedPickupId(loc.id)}
                            className="mt-0.5"
                          />
                          <div>
                            <p className="font-extrabold text-[#101f16]">{loc.name}</p>
                            <p className="text-[#55665c]">
                              {loc.address}, {loc.city} · {loc.hours} · {loc.phone}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  ) : null}
                </div>

                <PaymentGatewaySelector
                  totalPkr={total}
                  value={paymentSelection}
                  onChange={setPaymentSelection}
                  integrationsStatus={integrations}
                />

                {/* Order Notes */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="checkout-notes"
                    className="text-xs font-bold text-[#101f16]"
                  >
                    Order Notes / Delivery Instructions (Optional)
                  </label>
                  <textarea
                    id="checkout-notes"
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="e.g. Call before delivery, leave at reception..."
                    className="w-full px-3.5 py-2 rounded-lg bg-white text-xs border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                </div>

                {/* Billing Information */}
                <div className="rounded-xl border border-[#dce6de] bg-white p-3 flex flex-col gap-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#101f16] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={sameAsShipping}
                      onChange={(e) => setSameAsShipping(e.target.checked)}
                      className="w-4 h-4 rounded border-[#cbd5ce] text-[#054223] focus:ring-[#054223]"
                    />
                    <span>Billing address same as shipping address</span>
                  </label>

                  {!sameAsShipping ? (
                    <div className="flex flex-col gap-2.5 pt-2 border-t border-[#e8f0ea]">
                      <input
                        type="text"
                        value={billingName}
                        onChange={(e) => setBillingName(e.target.value)}
                        placeholder="Billing Full Name *"
                        className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs focus:outline-none focus:border-[#054223]"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="tel"
                          value={billingPhone}
                          onChange={(e) => setBillingPhone(e.target.value)}
                          placeholder="Billing Phone"
                          className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs focus:outline-none focus:border-[#054223]"
                        />
                        <select
                          value={billingCity}
                          onChange={(e) => setBillingCity(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
                        >
                          {PAKISTAN_CITIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={billingAddress}
                        onChange={(e) => setBillingAddress(e.target.value)}
                        placeholder="Billing Street Address *"
                        className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs focus:outline-none focus:border-[#054223]"
                      />
                    </div>
                  ) : null}
                </div>

                {/* Complete Order Summary */}
                <div className="border-t border-[#dce6de] pt-3 flex flex-col gap-2 text-xs tabular-nums">
                  <h3 className="text-xs font-extrabold text-[#101f16] uppercase tracking-wide">
                    Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
                  </h3>
                  <div className="max-h-28 overflow-y-auto flex flex-col gap-1 pr-1 text-[11px] text-[#404942]">
                    {items.map((it) => (
                      <div
                        key={it.id}
                        className="flex justify-between gap-2"
                      >
                        <span className="truncate">
                          {it.title} × {it.quantity}
                        </span>
                        <span className="font-bold shrink-0">
                          Rs. {(it.price * it.quantity).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-[#e5ede7] pt-2 flex flex-col gap-1.5">
                    <div className="flex justify-between text-[#404942]">
                      <span>Subtotal</span>
                      <span>Rs. {subtotal.toLocaleString()}</span>
                    </div>
                    {discount > 0 ? (
                      <div className="flex justify-between text-[#054223] font-bold">
                        <span>Coupon Discount ({appliedCoupon?.code})</span>
                        <span>- Rs. {discount.toLocaleString()}</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between text-[#404942]">
                      <span>Estimated Tax (GST {TAX_RATE_PERCENT}%)</span>
                      <span>Rs. {tax.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-[#404942]">
                      <span>
                        Shipping ({selectedShippingOption?.name || city}) ·{' '}
                        {formatWeight(totalWeightGrams)}
                      </span>
                      <span className="font-bold text-[#054223]">
                        {deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee.toLocaleString()}`}
                      </span>
                    </div>
                    {selectedShippingOption ? (
                      <div className="flex items-center justify-between text-[11px] text-[#054223] bg-[#edf8f1] rounded-lg px-2.5 py-1.5 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Est. Delivery: {selectedShippingOption.estimatedDeliveryDate}</span>
                        </span>
                        <span className="text-[10px]">
                          {selectedShippingOption.estimatedDaysLabel}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex justify-between text-base font-extrabold text-[#101f16] pt-1.5 border-t border-[#dce6de]">
                      <span>Total Payable</span>
                      <span>Rs. {total.toLocaleString()}</span>
                    </div>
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

                <a
                  href={whatsappSummaryHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-md bg-[#149e49] hover:bg-[#0f853c] text-white text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Order on WhatsApp</span>
                </a>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
