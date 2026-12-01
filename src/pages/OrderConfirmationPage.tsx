import React, { useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  MapPin,
  PackageCheck,
  Printer,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { PageBanner } from '../components/PageBanner';
import { ResilientImage } from '../components/ResilientImage';
import { OrderReceipt } from '../types';

interface OrderConfirmationPageProps {
  order: OrderReceipt | null;
  onBackHome: () => void;
  onOpenAccountOrders: () => void;
  onTrackOrder?: (orderId: string) => void;
  onGoToCheckout: () => void;
}

export const OrderConfirmationPage: React.FC<OrderConfirmationPageProps> = ({
  order,
  onBackHome,
  onOpenAccountOrders,
  onTrackOrder,
  onGoToCheckout,
}) => {
  const [copiedId, setCopiedId] = React.useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [order?.orderId]);

  return (
    <div className="w-full bg-[#f8faf8] flex-1">
      <PageBanner
        title={order ? `Order #${order.orderId} Summary` : 'Order Summary'}
        subtitle={
          order
            ? 'Review your itemized herbal formulations, payment selection, and delivery address'
            : 'No active order summary selected'
        }
        breadcrumbs={[
          { label: 'Checkout', onClick: onGoToCheckout },
          { label: 'Order Confirmation' },
        ]}
        onBackHome={onBackHome}
        backLabel="Continue Shopping"
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
        {!order ? (
          <div className="rounded-2xl border border-[#dce6de] bg-white p-10 text-center flex flex-col items-center gap-3">
            <ShoppingBag className="w-10 h-10 text-[#0b4a26]" />
            <h2 className="text-lg font-extrabold text-[#101f16]">
              No order summary available yet
            </h2>
            <p className="text-xs sm:text-sm text-[#404942] max-w-md">
              Add herbal products to your basket and complete checkout to view your itemized order confirmation page.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              <button
                type="button"
                onClick={onGoToCheckout}
                className="px-5 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold"
              >
                Go to Basket &amp; Checkout
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="px-5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-xs font-bold text-[#101f16]"
              >
                Browse Storefront
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Top Status Card */}
            <div className="rounded-2xl border border-[#96d5a9] bg-[#f3f8f4] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="w-8 h-8 text-[#0b4a26] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0b4a26]">
                    Order Confirmation · {order.status ?? 'Awaiting Confirmation'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                    <h2 className="font-display-serif text-xl sm:text-2xl font-extrabold text-[#101f16] tabular-nums">
                      Order #{order.orderId}
                    </h2>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(order.orderId);
                        } catch {
                          // ignore
                        }
                        setCopiedId(true);
                        setTimeout(() => setCopiedId(false), 2500);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0b4a26] hover:bg-[#08381c] text-white text-[11px] font-extrabold transition-colors"
                    >
                      {copiedId ? (
                        <>
                          <Check className="w-3 h-3 text-[#f6c431]" />
                          <span>ID Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy ID</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-[#404942] mt-1">
                    Save or copy your Order ID (<strong>{order.orderId}</strong>) to track packing and COD dispatch anytime. Placed on <strong>{order.createdAt}</strong> for{' '}
                    <strong>{order.customerName}</strong>.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onTrackOrder ? (
                  <button
                    type="button"
                    onClick={() => onTrackOrder(order.orderId)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold"
                  >
                    <Truck className="w-4 h-4" />
                    <span>Track Order</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white border border-[#cbd5ce] hover:border-[#0b4a26] text-xs font-bold text-[#101f16] w-fit"
                >
                  <Printer className="w-4 h-4 text-[#0b4a26]" />
                  <span>Print Summary</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Itemized Products */}
              <div className="lg:col-span-7 rounded-2xl bg-white border border-[#dce6de] p-5 sm:p-6 flex flex-col gap-4">
                <h3 className="text-base font-extrabold text-[#101f16] flex items-center gap-2 pb-3 border-b border-[#e3ece5]">
                  <PackageCheck className="w-4 h-4 text-[#0b4a26]" />
                  <span>Ordered Herbal Products ({order.items.length})</span>
                </h3>

                <div className="flex flex-col divide-y divide-[#eff4f0]">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.image ? (
                          <ResilientImage
                            src={item.image}
                            alt={item.title}
                            className="w-14 h-14 object-cover rounded-lg border border-[#e3ece5] shrink-0"
                            fallbackLabel={item.title}
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-lg bg-[#e3f1e6] text-[#0b4a26] flex items-center justify-center shrink-0">
                            <ShoppingBag className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#101f16] truncate">
                            {item.title}
                          </p>
                          {item.packSize ? (
                            <span className="text-xs text-[#707971] block truncate">
                              {item.packSize}
                            </span>
                          ) : null}
                          <span className="text-xs text-[#404942] tabular-nums">
                            Rs. {item.price.toLocaleString()} × {item.quantity}
                          </span>
                        </div>
                      </div>

                      <span className="text-sm font-extrabold text-[#0b4a26] tabular-nums shrink-0">
                        Rs. {(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Delivery Details, Payment & Totals */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                <div className="rounded-2xl bg-white border border-[#dce6de] p-5 sm:p-6 flex flex-col gap-3">
                  <h3 className="text-base font-extrabold text-[#101f16] flex items-center gap-2 pb-2.5 border-b border-[#e3ece5]">
                    <MapPin className="w-4 h-4 text-[#0b4a26]" />
                    <span>Delivery &amp; Payment Details</span>
                  </h3>

                  <div className="flex flex-col gap-2 text-xs">
                    <div className="flex justify-between gap-3">
                      <span className="text-[#707971]">Recipient</span>
                      <span className="font-bold text-[#101f16] text-right">
                        {order.customerName}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#707971]">Mobile Phone</span>
                      <span className="font-bold text-[#101f16] tabular-nums">
                        {order.phone}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#707971]">Delivery Address</span>
                      <span className="font-bold text-[#101f16] text-right max-w-[230px]">
                        {order.address}, {order.city}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 pt-2 border-t border-[#eff4f0]">
                      <span className="text-[#707971] inline-flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5 text-[#0b4a26]" />
                        Payment Method
                      </span>
                      <span className="font-extrabold text-[#0b4a26]">
                        {order.paymentMethod}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#707971] inline-flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-[#0b4a26]" />
                        Estimated Dispatch
                      </span>
                      <span className="font-semibold text-[#101f16]">
                        {order.city === 'Lahore'
                          ? '24 Hours (Local)'
                          : '2–4 Working Days'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Totals */}
                <div className="rounded-2xl bg-[#f3edd6] border border-[#e5dcb8] p-5 sm:p-6 flex flex-col gap-2.5 text-xs tabular-nums">
                  <div className="flex justify-between text-[#404942]">
                    <span>Items Subtotal</span>
                    <span className="font-bold">
                      Rs. {order.subtotal.toLocaleString()}
                    </span>
                  </div>
                  {order.discount > 0 ? (
                    <div className="flex justify-between text-[#0b4a26] font-bold">
                      <span>Promo Discount</span>
                      <span>- Rs. {order.discount.toLocaleString()}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-[#404942]">
                    <span>Delivery Fee</span>
                    <span className="font-bold text-[#0b4a26]">
                      {order.deliveryFee === 0
                        ? 'FREE'
                        : `Rs. ${order.deliveryFee.toLocaleString()}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#101f16] pt-2.5 border-t border-[#dfd4aa]">
                    <span>Total Amount</span>
                    <span className="text-[#0b4a26]">
                      Rs. {order.total.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenAccountOrders}
                    className="flex-1 py-3 px-4 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold"
                  >
                    View in My Orders
                  </button>
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="flex-1 py-3 px-4 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs font-extrabold"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
