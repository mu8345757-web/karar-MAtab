import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ImagePlus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  RETURN_REASONS,
  checkReturnEligibility,
  loadReturnPolicy,
  loadReturnRequests,
  submitCustomerReturnRequest,
} from '../services/accountService';
import type {
  OrderReceipt,
  ReturnReason,
  ReturnRequest,
  ReturnStatus,
} from '../types';

interface AccountReturnsTabProps {
  orders: OrderReceipt[];
  customerEmail: string;
}

function returnStatusBadge(status: ReturnStatus): string {
  switch (status) {
    case 'Refunded':
      return 'bg-[#054223] text-white';
    case 'Approved':
    case 'Product Received':
    case 'Refund Processing':
      return 'bg-[#149e49] text-white';
    case 'Rejected':
      return 'bg-[#ba1a1a] text-white';
    default:
      return 'bg-[#f6c431] text-[#101f16]';
  }
}

export const AccountReturnsTab: React.FC<AccountReturnsTabProps> = ({
  orders,
  customerEmail,
}) => {
  const [requests, setRequests] = useState<ReturnRequest[]>(() =>
    loadReturnRequests()
  );
  const policy = useMemo(() => loadReturnPolicy(), []);
  const [selectedOrderId, setSelectedOrderId] = useState(
    orders[0]?.orderId ?? ''
  );
  const [selectedProductId, setSelectedProductId] = useState(
    orders[0]?.items[0]?.id ?? ''
  );
  const [returnQty, setReturnQty] = useState(1);
  const [reason, setReason] = useState<ReturnReason>(RETURN_REASONS[0]);
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const sync = () => setRequests(loadReturnRequests());
    window.addEventListener('karar:returns-updated', sync);
    return () => window.removeEventListener('karar:returns-updated', sync);
  }, []);

  const myRequests = useMemo(() => {
    const cleanEmail = customerEmail.trim().toLowerCase();
    const myOrderIds = new Set(orders.map((o) => o.orderId.toUpperCase()));
    return requests.filter(
      (r) =>
        (cleanEmail && r.customerEmail.toLowerCase() === cleanEmail) ||
        myOrderIds.has(r.orderId.toUpperCase())
    );
  }, [requests, customerEmail, orders]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.orderId === selectedOrderId) ?? orders[0] ?? null,
    [orders, selectedOrderId]
  );

  useEffect(() => {
    if (selectedOrder && selectedOrder.items.length > 0) {
      if (!selectedOrder.items.some((i) => i.id === selectedProductId)) {
        setSelectedProductId(selectedOrder.items[0].id);
        setReturnQty(1);
      }
    }
  }, [selectedOrder, selectedProductId]);

  const selectedItem =
    selectedOrder?.items.find((i) => i.id === selectedProductId) ?? null;

  const eligibility = useMemo(() => {
    if (!selectedOrder || !selectedItem) return null;
    return checkReturnEligibility({
      order: selectedOrder,
      productId: selectedItem.id,
      returnQuantity: returnQty,
      policy,
      existingRequests: myRequests,
    });
  }, [selectedOrder, selectedItem, returnQty, policy, myRequests]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const files = Array.from(e.target.files ?? []);
    if (images.length + files.length > 4) {
      setErrorMsg('You can attach up to 4 supporting images.');
      return;
    }
    files.forEach((file) => {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        setErrorMsg('Only PNG, JPG, or WEBP images are allowed.');
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        setErrorMsg('Each image must be smaller than 2 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev, reader.result as string].slice(0, 4));
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!selectedOrder || !selectedItem) {
      setErrorMsg('Please select an eligible order and product.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await submitCustomerReturnRequest({
        order: selectedOrder,
        productId: selectedItem.id,
        returnQuantity: returnQty,
        reason,
        description,
        supportingImages: images,
        customerEmail:
          customerEmail || selectedOrder.customerEmail || 'customer@kararmatab.local',
      });
      if (res.error || !res.data) {
        setErrorMsg(res.error || 'Could not submit return request.');
        return;
      }
      setDescription('');
      setImages([]);
      setReturnQty(1);
      setRequests(loadReturnRequests());
      setSuccessMsg(
        `Return request ${res.data.requestNumber} submitted! Our team will review it within 24 hours.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="border-b border-[#e3ece5] pb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
            Returns &amp; Refund Requests
          </h2>
          <p className="text-xs text-[#707971] mt-1">
            Eligible within <strong>{policy.returnWindowDays} days</strong> of order date. Refunds are processed only after verification.
          </p>
        </div>
      </div>

      {/* Request Form */}
      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#cbd5ce] bg-[#f8faf8] p-8 text-center text-xs text-[#55665c]">
          You do not have any orders eligible for return requests yet.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-5 flex flex-col gap-4"
        >
          <h3 className="text-sm font-extrabold text-[#054223] flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4" />
            <span>Submit New Return / Refund Request</span>
          </h3>

          {errorMsg ? (
            <div className="rounded-lg bg-[#fff2f2] border border-[#f5c2c2] px-3 py-2.5 text-xs font-bold text-[#ba1a1a] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {successMsg ? (
            <div className="rounded-lg bg-[#f1faf4] border border-[#96d5a9] px-3 py-2.5 text-xs font-bold text-[#054223] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 text-xs font-bold text-[#101f16]">
              Select Order
              <select
                value={selectedOrder?.orderId ?? ''}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs font-semibold"
              >
                {orders.map((o) => (
                  <option key={o.orderId} value={o.orderId}>
                    #{o.orderId} — Rs. {o.total.toLocaleString()} ({o.status || 'Confirmed'})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold text-[#101f16]">
              Select Product
              <select
                value={selectedProductId}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  setReturnQty(1);
                }}
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs font-semibold"
              >
                {(selectedOrder?.items ?? []).map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.title} (Qty: {it.quantity})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold text-[#101f16]">
              Return Quantity
              <input
                type="number"
                min={1}
                max={selectedItem?.quantity ?? 1}
                value={returnQty}
                onChange={(e) =>
                  setReturnQty(
                    Math.max(1, Math.min(selectedItem?.quantity ?? 1, Number(e.target.value) || 1))
                  )
                }
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs font-bold"
              />
            </label>
          </div>

          {eligibility && !eligibility.eligible ? (
            <div className="rounded-lg bg-[#fffbeb] border border-[#fde68a] px-3 py-2 text-xs font-semibold text-[#92400e]">
              {eligibility.reason}
            </div>
          ) : selectedItem ? (
            <p className="text-xs font-bold text-[#054223]">
              Estimated Refund Amount:{' '}
              <span className="tabular-nums">
                Rs. {(selectedItem.price * returnQty).toLocaleString()}
              </span>
            </p>
          ) : null}

          <label className="flex flex-col gap-1 text-xs font-bold text-[#101f16]">
            Return Reason
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as ReturnReason)}
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs font-semibold"
            >
              {RETURN_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-[#101f16]">
            Description &amp; Issue Details
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the condition of the parcel or product (minimum 10 characters)..."
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs font-normal"
            />
          </label>

          {/* Supporting Images Upload */}
          <div className="flex flex-col gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#054223] cursor-pointer w-fit px-3 py-2 rounded-lg border border-[#cbe8dc] bg-white hover:bg-[#edf8f1]">
              <ImagePlus className="w-4 h-4" />
              <span>Upload Supporting Photos (Optional, max 4 · 2MB)</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            {images.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {images.map((src, idx) => (
                  <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#dce6de]">
                    <img src={src} alt="Return proof" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || (eligibility ? !eligibility.eligible : false)}
            className="w-fit px-5 py-2.5 rounded-lg bg-[#054223] hover:bg-[#032e18] disabled:opacity-50 text-white text-xs font-extrabold"
          >
            {isSubmitting ? 'Submitting Request...' : 'Submit Refund Request'}
          </button>
        </form>
      )}

      {/* Existing Requests */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-extrabold text-[#101f16]">
          Your Return Requests ({myRequests.length})
        </h3>
        {myRequests.length === 0 ? (
          <div className="rounded-xl border border-[#dce6de] bg-white p-6 text-center text-xs text-[#707971]">
            No return or refund requests submitted yet.
          </div>
        ) : (
          myRequests.map((req) => (
            <div
              key={req.id}
              className="rounded-xl border border-[#dce6de] bg-white p-4 flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-extrabold text-[#054223]">
                    {req.requestNumber}
                  </span>
                  <span className="text-xs text-[#55665c] ml-2">
                    Order #{req.orderId} · {req.reason}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${returnStatusBadge(
                    req.status
                  )}`}
                >
                  {req.status}
                </span>
              </div>

              <div className="text-xs text-[#404942]">
                {req.items.map((it) => (
                  <p key={it.productId}>
                    <strong>{it.title}</strong> × {it.returnQuantity} (Refund: Rs.{' '}
                    {it.refundAmount.toLocaleString()})
                  </p>
                ))}
                <p className="mt-1">{req.description}</p>
              </div>

              {req.adminResponse ? (
                <div className="rounded-lg bg-[#f4faf6] border border-[#cbe8dc] px-3 py-2 text-xs text-[#054223]">
                  <strong>Store Response:</strong> {req.adminResponse}
                </div>
              ) : null}

              <div className="border-t border-[#edf4f0] pt-2 flex flex-col gap-1">
                <span className="text-[10px] font-extrabold text-[#707971] uppercase flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Status History</span>
                </span>
                {req.history.slice(0, 3).map((h) => (
                  <p key={h.id} className="text-[11px] text-[#55665c]">
                    <strong className="text-[#101f16]">{h.status}</strong> — {h.note} ({new Date(h.timestamp).toLocaleString()})
                  </p>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
