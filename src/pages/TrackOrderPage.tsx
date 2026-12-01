import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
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
import { OrderReceipt } from '../types';

interface TrackOrderPageProps {
  initialOrderId?: string;
  orders: OrderReceipt[];
  onBackHome: () => void;
  onShopMore: () => void;
}

const PROGRESS_STEPS = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'processing', label: 'Packing & Confirmation' },
  { key: 'shipped', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
] as const;

function getProgressIndex(status?: string): number {
  const s = (status || '').toLowerCase();
  if (s.includes('deliver')) return 3;
  if (s.includes('ship') || s.includes('dispatch')) return 2;
  if (s.includes('process') || s.includes('confirm')) return 1;
  return 0;
}

function getStatusBadgeStyle(status?: string): {
  label: string;
  className: string;
} {
  const s = (status || '').toLowerCase();
  if (s === 'cancelled') {
    return {
      label: 'Cancelled',
      className: 'bg-[#ba1a1a] text-white',
    };
  }
  if (s === 'delivered') {
    return {
      label: 'Delivered',
      className: 'bg-[#0b4a26] text-white',
    };
  }
  if (s === 'shipped') {
    return {
      label: 'Shipped',
      className: 'bg-[#149e49] text-white',
    };
  }
  if (s === 'processing') {
    return {
      label: 'Processing',
      className: 'bg-[#f6c431] text-[#101f16]',
    };
  }
  return {
    label: status || 'Confirmed',
    className: 'bg-[#0b4a26] text-white',
  };
}

export const TrackOrderPage: React.FC<TrackOrderPageProps> = ({
  initialOrderId,
  orders,
  onBackHome,
  onShopMore,
}) => {
  const [queryId, setQueryId] = useState(initialOrderId ?? '');
  const [trackedOrder, setTrackedOrder] = useState<OrderReceipt | null>(() => {
    if (initialOrderId) {
      const clean = initialOrderId.trim().replace(/^#/, '').toUpperCase();
      return (
        orders.find(
          (o) => o.orderId.trim().replace(/^#/, '').toUpperCase() === clean
        ) ?? null
      );
    }
    return null;
  });
  const [hasSearched, setHasSearched] = useState(Boolean(initialOrderId));
  const [isSearching, setIsSearching] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const lookupOrder = async (rawCode: string) => {
    const clean = rawCode.trim().replace(/^#/, '').toUpperCase();
    if (!clean) {
      setTrackedOrder(null);
      setHasSearched(false);
      return;
    }

    setHasSearched(true);
    const localMatch = orders.find(
      (o) => o.orderId.trim().replace(/^#/, '').toUpperCase() === clean
    );
    if (localMatch) {
      setTrackedOrder(localMatch);
      return;
    }

    setIsSearching(true);
    try {
      const remoteMatch = await fetchOrderByCodeFromSupabase(clean);
      setTrackedOrder(remoteMatch);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (initialOrderId) {
      setQueryId(initialOrderId);
      void lookupOrder(initialOrderId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrderId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void lookupOrder(queryId);
  };

  const handleCopyId = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopiedId(orderId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(orderId);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const badge = getStatusBadgeStyle(trackedOrder?.status);
  const activeStep = getProgressIndex(trackedOrder?.status);

  return (
    <div className="w-full bg-[#f8faf8] flex-1">
      {/* Top Breadcrumb Bar matching screenshot layout */}
      <div className="bg-white border-b border-[#e5ece7]">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1 font-bold text-[#0b4a26] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <span className="text-[#9aa59d]">/</span>
            <span className="font-extrabold text-[#101f16]">
              Track Your Order
            </span>
          </div>
          <span className="hidden sm:inline font-bold text-[#0b4a26]">
            100% Pure Unani Herbal Care
          </span>
        </div>
      </div>

      {/* Main Centered Tracking Card */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="rounded-2xl border border-[#dce6de] bg-white p-5 sm:p-8 shadow-xs flex flex-col gap-5">
          <div>
            <h1 className="font-display-serif text-xl sm:text-2xl font-extrabold text-[#101f16]">
              Track Your Order
            </h1>
            <p className="text-xs sm:text-sm text-[#404942] mt-1">
              Enter your Order ID (e.g. KM-5663) to check packing and Cash on Delivery dispatch status.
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
                placeholder="Enter your Order ID (e.g. KM-5663)..."
                aria-label="Enter your Order ID"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-sm font-semibold text-[#101f16] focus:outline-none focus:border-[#0b4a26]"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || !queryId.trim()}
              className="px-5 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 shrink-0"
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

          {/* Saved Recent Orders Quick Chips */}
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
                        ? 'bg-[#0b4a26] text-white border-[#0b4a26]'
                        : 'bg-[#f4faf6] text-[#0b4a26] border-[#cbe8dc] hover:bg-[#e3f1e6]'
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
              <Loader2 className="w-4 h-4 animate-spin text-[#0b4a26]" />
              <span>Looking up Order #{queryId.trim().replace(/^#/, '').toUpperCase()}...</span>
            </div>
          ) : trackedOrder ? (
            <div className="rounded-xl border border-[#b8dfc5] bg-[#f1faf4] p-4 sm:p-5 flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-[#0b4a26]" />
                  <span className="text-base sm:text-lg font-extrabold text-[#0b4a26] tabular-nums">
                    {trackedOrder.orderId}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyId(trackedOrder.orderId)}
                    title="Copy Order ID"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#cbe8dc] text-[11px] font-bold text-[#0b4a26] hover:bg-[#e3f1e6]"
                  >
                    {copiedId === trackedOrder.orderId ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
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

              <div className="flex flex-col gap-1.5 text-xs sm:text-sm text-[#101f16]">
                <p>
                  <strong className="text-[#404942]">Customer:</strong>{' '}
                  {trackedOrder.customerName} ({trackedOrder.phone}) ·{' '}
                  {trackedOrder.city}
                </p>
                <p className="flex items-start gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0b4a26] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#404942]">Address:</strong>{' '}
                    {trackedOrder.address}
                  </span>
                </p>
                <p>
                  <strong className="text-[#404942]">Payment:</strong>{' '}
                  {trackedOrder.paymentMethod}
                </p>
                {trackedOrder.createdAt ? (
                  <p className="text-xs text-[#55665c]">
                    Placed on {trackedOrder.createdAt}
                  </p>
                ) : null}
              </div>

              {/* Order Status Timeline */}
              {trackedOrder.status?.toLowerCase() !== 'cancelled' ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#d1ead9]">
                  {PROGRESS_STEPS.map((step, idx) => {
                    const reached = idx <= activeStep;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-lg px-2.5 py-2 border text-[11px] font-bold flex items-center gap-1.5 ${
                          reached
                            ? 'bg-white border-[#96d5a9] text-[#0b4a26]'
                            : 'bg-white/60 border-[#e0ebe3] text-[#707971]'
                        }`}
                      >
                        {reached ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#149e49] shrink-0" />
                        ) : (
                          <Truck className="w-3.5 h-3.5 shrink-0 opacity-50" />
                        )}
                        <span className="truncate">{step.label}</span>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {/* Ordered Items */}
              {trackedOrder.items && trackedOrder.items.length > 0 ? (
                <div className="bg-white rounded-lg border border-[#dce6de] p-3 flex flex-col gap-1.5 text-xs">
                  <div className="font-extrabold text-[#101f16] flex items-center gap-1.5">
                    <PackageCheck className="w-3.5 h-3.5 text-[#0b4a26]" />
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
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-sm sm:text-base font-extrabold text-[#0b4a26] tabular-nums">
                  Total Payable: Rs. {trackedOrder.total.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={onShopMore}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Shop More</span>
                </button>
              </div>
            </div>
          ) : hasSearched ? (
            <div className="rounded-xl border border-[#f5c2c2] bg-[#fff5f5] p-5 text-center flex flex-col items-center gap-2">
              <p className="text-sm font-extrabold text-[#ba1a1a]">
                Order #{queryId.trim().replace(/^#/, '').toUpperCase()} not found
              </p>
              <p className="text-xs text-[#55665c] max-w-md">
                Please double-check the Order ID from your confirmation receipt (e.g. KM-5663) and try again.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#cbd5ce] bg-[#f8faf8] p-6 text-center flex flex-col items-center gap-2">
              <Truck className="w-7 h-7 text-[#0b4a26]" />
              <p className="text-xs sm:text-sm font-semibold text-[#404942]">
                Paste or enter your saved Order ID above to view real-time packing &amp; dispatch status.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
