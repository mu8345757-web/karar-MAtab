import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  MapPin,
  Package,
  PackageCheck,
  Search,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { fetchOrderByCodeFromSupabase } from '../services/api';
import {
  DELIVERY_STATUS_STEPS,
  findShipmentForOrderOrTracking,
  formatWeight,
  normalizeDeliveryStatus,
} from '../services/shippingService';
import type { OrderReceipt, ShipmentRecord } from '../types';

interface TrackOrderPageProps {
  initialOrderId?: string;
  orders: OrderReceipt[];
  currentUserEmail?: string;
  currentUserId?: string | null;
  onBackHome: () => void;
  onShopMore: () => void;
}

function getProgressIndex(status?: string): number {
  const normalized = normalizeDeliveryStatus(status);
  if (normalized === 'Delivered') return 4;
  if (normalized === 'Out for Delivery') return 3;
  if (normalized === 'Shipped') return 2;
  if (normalized === 'Processing') return 1;
  return 0;
}

function getStatusBadgeStyle(status?: string): {
  label: string;
  className: string;
} {
  const normalized = normalizeDeliveryStatus(status);
  if (normalized === 'Cancelled') {
    return { label: 'Cancelled', className: 'bg-[#ba1a1a] text-white' };
  }
  if (normalized === 'Delivered') {
    return { label: 'Delivered', className: 'bg-[#054223] text-white' };
  }
  if (normalized === 'Out for Delivery') {
    return { label: 'Out for Delivery', className: 'bg-[#149e49] text-white' };
  }
  if (normalized === 'Shipped') {
    return { label: 'Shipped', className: 'bg-[#1d6f42] text-white' };
  }
  if (normalized === 'Processing') {
    return { label: 'Processing', className: 'bg-[#f6c431] text-[#101f16]' };
  }
  return { label: 'Order Confirmed', className: 'bg-[#054223] text-white' };
}

export const TrackOrderPage: React.FC<TrackOrderPageProps> = ({
  initialOrderId,
  orders,
  currentUserEmail,
  currentUserId,
  onBackHome,
  onShopMore,
}) => {
  const normalizedUserEmail = (currentUserEmail ?? '').trim().toLowerCase();
  const isSignedIn = Boolean(normalizedUserEmail || currentUserId);
  const [queryId, setQueryId] = useState(initialOrderId ?? '');
  const [trackedOrder, setTrackedOrder] = useState<OrderReceipt | null>(null);
  const [trackedShipment, setTrackedShipment] = useState<ShipmentRecord | null>(
    null
  );
  const [hasSearched, setHasSearched] = useState(Boolean(initialOrderId));
  const [isSearching, setIsSearching] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const userOwnsOrder = (ord: OrderReceipt): boolean => {
    if (!isSignedIn) return false;
    const matchesList = orders.some(
      (o) => o.orderId.trim().toUpperCase() === ord.orderId.trim().toUpperCase()
    );
    if (matchesList) return true;
    const orderEmail = (ord.customerEmail ?? '').trim().toLowerCase();
    return (
      Boolean(currentUserId && ord.userId && ord.userId === currentUserId) ||
      Boolean(normalizedUserEmail && orderEmail && orderEmail === normalizedUserEmail)
    );
  };

  useEffect(() => {
    if (!isSignedIn) {
      setTrackedOrder(null);
      setTrackedShipment(null);
      return;
    }
    setTrackedOrder((prev) => {
      if (!prev) return null;
      return userOwnsOrder(prev) ? prev : null;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, isSignedIn, currentUserId, normalizedUserEmail]);

  const lookupOrder = async (rawCode: string) => {
    const clean = rawCode.trim().replace(/^#/, '').toUpperCase();
    if (!clean) {
      setTrackedOrder(null);
      setTrackedShipment(null);
      setHasSearched(false);
      return;
    }

    setHasSearched(true);
    if (!isSignedIn) {
      setTrackedOrder(null);
      setTrackedShipment(null);
      return;
    }

    // Check local owned orders by Order ID or Tracking Number
    const shipmentHit = findShipmentForOrderOrTracking(clean);
    const localMatch = orders.find((o) => {
      const idMatch = o.orderId.trim().replace(/^#/, '').toUpperCase() === clean;
      const trkMatch =
        (o.trackingNumber ?? '').trim().toUpperCase() === clean ||
        (shipmentHit &&
          o.orderId.trim().toUpperCase() === shipmentHit.orderId.toUpperCase());
      return idMatch || trkMatch;
    });

    if (localMatch) {
      setTrackedOrder(localMatch);
      setTrackedShipment(
        shipmentHit || findShipmentForOrderOrTracking(localMatch.orderId)
      );
      return;
    }

    setIsSearching(true);
    try {
      const orderCodeToFetch = shipmentHit ? shipmentHit.orderId : clean;
      const remoteMatch = await fetchOrderByCodeFromSupabase(orderCodeToFetch);
      if (!remoteMatch || !userOwnsOrder(remoteMatch)) {
        setTrackedOrder(null);
        setTrackedShipment(null);
        return;
      }
      setTrackedOrder(remoteMatch);
      setTrackedShipment(
        shipmentHit || findShipmentForOrderOrTracking(remoteMatch.orderId)
      );
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (initialOrderId) {
      setQueryId(initialOrderId);
      void lookupOrder(initialOrderId);
    }
    const onShipmentsUpdated = () => {
      if (queryId.trim()) {
        void lookupOrder(queryId);
      }
    };
    window.addEventListener('karar:shipments-updated', onShipmentsUpdated);
    return () => {
      window.removeEventListener('karar:shipments-updated', onShipmentsUpdated);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrderId, isSignedIn, currentUserId, normalizedUserEmail]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void lookupOrder(queryId);
  };

  const handleCopy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // ignore clipboard errors
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const effectiveStatus = trackedShipment?.deliveryStatus || trackedOrder?.status;
  const badge = getStatusBadgeStyle(effectiveStatus);
  const activeStep = getProgressIndex(effectiveStatus);
  const displayTrackingNumber =
    trackedShipment?.trackingNumber || trackedOrder?.trackingNumber || null;
  const displayCourier =
    trackedShipment?.courierName || trackedOrder?.courierName || 'Karar Express / Pending';
  const displayEta =
    trackedShipment?.estimatedDeliveryDate ||
    trackedOrder?.estimatedDeliveryDate ||
    '2–4 business days';
  const displayMethod =
    trackedShipment?.shippingMethodName ||
    trackedOrder?.shippingMethodName ||
    (trackedOrder?.deliveryFee === 0 ? 'Free Shipping' : 'City-Based Delivery');
  const displayWeight =
    trackedShipment?.totalWeightGrams || trackedOrder?.totalWeightGrams || 0;
  const eventsList =
    trackedShipment?.events && trackedShipment.events.length > 0
      ? trackedShipment.events
      : trackedOrder?.shipmentEvents || [];

  return (
    <div className="w-full bg-[#f8faf8] flex-1">
      {/* Top Breadcrumb Bar */}
      <div className="bg-white border-b border-[#e5ece7]">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1 font-bold text-[#054223] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <span className="text-[#9aa59d]">/</span>
            <span className="font-extrabold text-[#101f16]">
              Order Tracking
            </span>
          </div>
          <span className="hidden sm:inline font-bold text-[#054223]">
            Live Shipping &amp; Delivery Updates
          </span>
        </div>
      </div>

      {/* Main Tracking Card */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="rounded-2xl border border-[#dce6de] bg-white p-5 sm:p-8 shadow-xs flex flex-col gap-5">
          <div>
            <h1 className="font-display-serif text-xl sm:text-2xl font-extrabold text-[#101f16]">
              Track Your Order
            </h1>
            <p className="text-xs sm:text-sm text-[#404942] mt-1">
              Enter your <strong>Order ID</strong> (e.g. KM-5952) or{' '}
              <strong>Tracking Number</strong> (e.g. TRK-KM5952-4401) to view real-time delivery status.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#707971] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queryId}
                onChange={(e) => setQueryId(e.target.value)}
                placeholder="Order ID or Tracking Number..."
                aria-label="Enter your Order ID or Tracking Number"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-sm font-semibold text-[#101f16] focus:outline-none focus:border-[#054223]"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || !queryId.trim()}
              className="px-5 py-2.5 rounded-lg bg-[#054223] hover:bg-[#032e18] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              {isSearching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Checking...</span>
                </>
              ) : (
                <span>Track Order</span>
              )}
            </button>
          </form>

          {/* Saved Recent Orders Quick Chips (Owned Orders Only) */}
          {orders.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[#707971]">Your Saved Order IDs:</span>
              {orders.slice(0, 5).map((ord) => {
                const isSelected =
                  trackedOrder?.orderId.toUpperCase() ===
                  ord.orderId.toUpperCase();
                return (
                  <button
                    key={ord.orderId}
                    type="button"
                    onClick={() => {
                      setQueryId(ord.orderId);
                      void lookupOrder(ord.orderId);
                    }}
                    className={`px-2.5 py-1 rounded-full font-bold tabular-nums border transition-colors ${
                      isSelected
                        ? 'bg-[#054223] text-white border-[#054223]'
                        : 'bg-[#f4faf6] text-[#054223] border-[#cbe8dc] hover:bg-[#e3f1e6]'
                    }`}
                  >
                    #{ord.orderId}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Result Card */}
          {isSearching ? (
            <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-6 text-center text-xs font-semibold text-[#404942] flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#054223]" />
              <span>
                Looking up #{queryId.trim().replace(/^#/, '').toUpperCase()}...
              </span>
            </div>
          ) : trackedOrder ? (
            <div className="rounded-xl border border-[#b8dfc5] bg-[#f1faf4] p-4 sm:p-6 flex flex-col gap-4">
              {/* Top Row: Order ID & Status Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Package className="w-5 h-5 text-[#054223]" />
                  <span className="text-base sm:text-lg font-extrabold text-[#054223] tabular-nums">
                    {trackedOrder.orderId}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy(trackedOrder.orderId, 'order')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#cbe8dc] text-[11px] font-bold text-[#054223] hover:bg-[#e3f1e6]"
                  >
                    {copiedKey === 'order' ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                </div>

                <span
                  className={`text-xs font-extrabold px-3 py-1 rounded-full ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>

              {/* Shipping & Tracking Info Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white rounded-xl border border-[#d1ead9] p-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-[#707971] uppercase block">
                    Tracking Number
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="font-mono font-extrabold text-[#054223] truncate">
                      {displayTrackingNumber || 'Pending assignment'}
                    </span>
                    {displayTrackingNumber ? (
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(displayTrackingNumber, 'tracking')
                        }
                        className="text-[#054223] hover:opacity-75"
                        title="Copy Tracking Number"
                      >
                        {copiedKey === 'tracking' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    ) : null}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#707971] uppercase block">
                    Courier &amp; Method
                  </span>
                  <span className="font-bold text-[#101f16] block mt-0.5 truncate">
                    {displayCourier}
                  </span>
                  <span className="text-[10px] text-[#55665c]">{displayMethod}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#707971] uppercase block">
                    Estimated Delivery
                  </span>
                  <span className="font-extrabold text-[#054223] mt-0.5 inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{displayEta}</span>
                  </span>
                </div>
              </div>

              {/* Customer Details */}
              <div className="flex flex-col gap-1 text-xs sm:text-sm text-[#101f16]">
                <p>
                  <strong className="text-[#404942]">Customer:</strong>{' '}
                  {trackedOrder.customerName} ({trackedOrder.phone}) ·{' '}
                  {trackedOrder.city}
                  {trackedOrder.province ? `, ${trackedOrder.province}` : ''}
                  {trackedOrder.country ? `, ${trackedOrder.country}` : ''}
                </p>
                <p className="flex items-start gap-1.5">
                  <MapPin className="w-4 h-4 text-[#054223] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#404942]">Address:</strong>{' '}
                    {trackedOrder.address}
                  </span>
                </p>
                <p className="text-xs text-[#404942]">
                  <strong>Payment:</strong> {trackedOrder.paymentMethod}
                  {displayWeight > 0 ? ` · Weight: ${formatWeight(displayWeight)}` : ''}
                  {trackedOrder.createdAt ? ` · Placed on ${trackedOrder.createdAt}` : ''}
                </p>
              </div>

              {/* 5-Step Delivery Progress Timeline */}
              {badge.label !== 'Cancelled' ? (
                <div className="border-t border-[#d1ead9] pt-4 flex flex-col gap-2">
                  <h2 className="text-xs font-extrabold text-[#101f16] uppercase tracking-wide">
                    Delivery Progress Timeline
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {DELIVERY_STATUS_STEPS.map((step, idx) => {
                      const reached = idx <= activeStep;
                      const current = idx === activeStep;
                      return (
                        <div
                          key={step.status}
                          className={`rounded-xl p-2.5 border flex flex-col gap-1 transition-all ${
                            current
                              ? 'bg-[#054223] border-[#054223] text-white shadow-xs'
                              : reached
                              ? 'bg-white border-[#8fd1a6] text-[#054223]'
                              : 'bg-white/60 border-[#e0ebe3] text-[#707971]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
                            {reached ? (
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  current ? 'text-[#f6c431]' : 'text-[#149e49]'
                                }`}
                              />
                            ) : (
                              <Truck className="w-3.5 h-3.5 shrink-0 opacity-50" />
                            )}
                            <span className="leading-tight">{step.shortLabel}</span>
                          </div>
                          <p
                            className={`text-[10px] leading-snug ${
                              current ? 'text-white/85' : 'text-[#55665c]'
                            }`}
                          >
                            {step.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Detailed Shipment Events Log */}
              {eventsList.length > 0 ? (
                <div className="bg-white rounded-xl border border-[#dce6de] p-3.5 flex flex-col gap-2.5">
                  <div className="font-extrabold text-xs text-[#101f16] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#054223]" />
                    <span>Shipment Activity History ({eventsList.length})</span>
                  </div>
                  <div className="flex flex-col gap-2 border-l-2 border-[#b8dfc5] pl-3 ml-1">
                    {eventsList.map((ev) => (
                      <div key={ev.id} className="text-xs relative">
                        <span className="w-2 h-2 rounded-full bg-[#054223] absolute -left-[17px] top-1.5" />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-extrabold text-[#054223]">
                            {ev.status}
                          </span>
                          <span className="text-[10px] text-[#707971]">
                            {new Date(ev.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[#404942] text-[11px] mt-0.5">
                          {ev.description}
                        </p>
                        <p className="text-[10px] text-[#707971]">
                          Location: {ev.location}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Ordered Items */}
              {trackedOrder.items && trackedOrder.items.length > 0 ? (
                <div className="bg-white rounded-xl border border-[#dce6de] p-3 flex flex-col gap-1.5 text-xs">
                  <div className="font-extrabold text-[#101f16] flex items-center gap-1.5">
                    <PackageCheck className="w-3.5 h-3.5 text-[#054223]" />
                    <span>Items ({trackedOrder.items.length})</span>
                  </div>
                  {trackedOrder.items.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="flex items-center justify-between gap-2 text-[#404942]"
                    >
                      <span className="truncate">
                        {item.title}
                        {item.packSize ? ` (${item.packSize})` : ''} ×{' '}
                        {item.quantity}
                      </span>
                      <span className="font-bold text-[#101f16] tabular-nums shrink-0">
                        Rs. {(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  <div className="border-t border-[#e5ece7] pt-1.5 flex justify-between text-[11px] font-bold text-[#054223]">
                    <span>Shipping ({displayMethod})</span>
                    <span>
                      {trackedOrder.deliveryFee === 0
                        ? 'FREE'
                        : `Rs. ${trackedOrder.deliveryFee.toLocaleString()}`}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-sm sm:text-base font-extrabold text-[#054223] tabular-nums">
                  Total Payable: Rs. {trackedOrder.total.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={onShopMore}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Shop More</span>
                </button>
              </div>
            </div>
          ) : hasSearched && !isSignedIn ? (
            <div className="rounded-xl border border-[#f5c2c2] bg-[#fff5f5] p-5 text-center flex flex-col items-center gap-2">
              <p className="text-sm font-extrabold text-[#ba1a1a]">
                Please sign in to view your order
              </p>
              <p className="text-xs text-[#55665c] max-w-md">
                For privacy, please sign in with the email address used to place your order so you only see your own orders.
              </p>
            </div>
          ) : hasSearched ? (
            <div className="rounded-xl border border-[#f5c2c2] bg-[#fff5f5] p-5 text-center flex flex-col items-center gap-2">
              <p className="text-sm font-extrabold text-[#ba1a1a]">
                No order found for &ldquo;{queryId.trim().replace(/^#/, '').toUpperCase()}&rdquo;
              </p>
              <p className="text-xs text-[#55665c] max-w-md">
                Please double-check your Order ID or Tracking Number, or make sure you are signed in with the email used to place the order.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#cbd5ce] bg-[#f8faf8] p-6 text-center flex flex-col items-center gap-2">
              <Truck className="w-7 h-7 text-[#054223]" />
              <p className="text-xs sm:text-sm font-semibold text-[#404942]">
                {isSignedIn
                  ? 'Enter your Order ID or Tracking Number above to see your 5-step delivery timeline and shipment events.'
                  : 'Sign in with your email to view your saved Order IDs and track deliveries securely.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
