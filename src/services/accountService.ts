import { getSupabaseClient } from '../lib/supabase';
import type {
  InvoiceRecord,
  OrderReceipt,
  Product,
  ReorderResult,
  ReturnPolicyConfig,
  ReturnReason,
  ReturnRequest,
  ReturnStatus,
} from '../types';
import {
  buildInvoiceFromOrder,
  checkReturnEligibility,
  computeReorderPlan,
  createDefaultReturnPolicy,
  validateRefundTransition,
} from './accountMath';

export * from './accountMath';

const INVOICES_KEY = 'karar_invoices_v1';
const RETURNS_KEY = 'karar_return_requests_v1';
const RETURN_POLICY_KEY = 'karar_return_policy_v1';

// ---------------------------------------------------------------------------
// Invoice Persistence
// ---------------------------------------------------------------------------
export function loadInvoices(): InvoiceRecord[] {
  try {
    const raw = window.localStorage.getItem(INVOICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InvoiceRecord[]) : [];
  } catch {
    return [];
  }
}

export function getOrCreateInvoiceForOrder(order: OrderReceipt): InvoiceRecord {
  const existing = loadInvoices();
  const hit = existing.find(
    (inv) => inv.orderId.toUpperCase() === order.orderId.toUpperCase()
  );
  if (hit) return hit;
  const created = buildInvoiceFromOrder(order);
  try {
    window.localStorage.setItem(INVOICES_KEY, JSON.stringify([created, ...existing]));
  } catch {
    // ignore
  }
  void syncInvoiceToSupabase(created);
  return created;
}

export async function syncInvoiceToSupabase(invoice: InvoiceRecord): Promise<void> {
  const client = await getSupabaseClient();
  if (!client) return;
  try {
    await client.from('invoices').upsert(
      {
        invoice_number: invoice.invoiceNumber,
        order_code: invoice.orderId,
        customer_email: invoice.customerEmail?.toLowerCase() ?? null,
        customer_name: invoice.customerName,
        customer_phone: invoice.customerPhone,
        billing_address: invoice.billingAddress,
        shipping_address: invoice.shippingAddress,
        items: invoice.items,
        subtotal: Math.round(invoice.subtotal),
        shipping_charges: Math.round(invoice.shippingCharges),
        discount: Math.round(invoice.discount),
        tax: Math.round(invoice.tax),
        grand_total: Math.round(invoice.grandTotal),
        payment_method: invoice.paymentMethod,
        payment_status: invoice.paymentStatus,
      },
      { onConflict: 'order_code' }
    );
  } catch {
    // ignore if table not migrated yet
  }
}

// ---------------------------------------------------------------------------
// Return Policy & Return Requests CRUD
// ---------------------------------------------------------------------------
export function loadReturnPolicy(): ReturnPolicyConfig {
  try {
    const raw = window.localStorage.getItem(RETURN_POLICY_KEY);
    if (!raw) return createDefaultReturnPolicy();
    return { ...createDefaultReturnPolicy(), ...(JSON.parse(raw) as Partial<ReturnPolicyConfig>) };
  } catch {
    return createDefaultReturnPolicy();
  }
}

export function saveReturnPolicy(policy: ReturnPolicyConfig): ReturnPolicyConfig {
  const next = { ...policy, updatedAt: new Date().toISOString() };
  try {
    window.localStorage.setItem(RETURN_POLICY_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('karar:returns-updated'));
  } catch {
    // ignore
  }
  void getSupabaseClient().then((client) => {
    if (!client) return;
    void client.from('return_policy_settings').upsert({
      id: 'default',
      return_window_days: next.returnWindowDays,
      allow_partial_returns: next.allowPartialReturns,
      require_description: next.requireDescription,
      require_refund_confirmation: next.requireRefundConfirmation,
      enabled: next.enabled,
      updated_at: next.updatedAt,
    });
  });
  return next;
}

export function loadReturnRequests(): ReturnRequest[] {
  try {
    const raw = window.localStorage.getItem(RETURNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ReturnRequest[]) : [];
  } catch {
    return [];
  }
}

export function saveReturnRequests(requests: ReturnRequest[]): void {
  try {
    window.localStorage.setItem(RETURNS_KEY, JSON.stringify(requests));
    window.dispatchEvent(new CustomEvent('karar:returns-updated'));
  } catch {
    // ignore
  }
}

export async function submitCustomerReturnRequest(input: {
  order: OrderReceipt;
  productId: string;
  returnQuantity: number;
  reason: ReturnReason;
  description: string;
  supportingImages: string[];
  customerEmail: string;
}): Promise<{ data: ReturnRequest | null; error: string | null }> {
  const policy = loadReturnPolicy();
  const existing = loadReturnRequests();

  // Verify supporting image safety (data URL images or https URLs only, max 4)
  if (input.supportingImages.length > 4) {
    return { data: null, error: 'Maximum 4 supporting images allowed.' };
  }
  for (const img of input.supportingImages) {
    const ok = /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(img) || /^https:\/\//i.test(img);
    if (!ok) {
      return { data: null, error: 'Invalid supporting image format.' };
    }
  }

  if (policy.requireDescription && input.description.trim().length < 10) {
    return {
      data: null,
      error: 'Please provide at least 10 characters explaining the return reason.',
    };
  }

  // Server validation if reachable
  try {
    const resp = await fetch('/api/account/validate-return-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order: input.order,
        productId: input.productId,
        returnQuantity: input.returnQuantity,
        policy,
        existingRequests: existing,
      }),
    });
    if (resp.ok) {
      const check = (await resp.json()) as { eligible?: boolean; reason?: string };
      if (!check.eligible) {
        return { data: null, error: check.reason || 'Return request is not eligible.' };
      }
    }
  } catch {
    // Fallback to shared pure check
  }

  const eligibility = checkReturnEligibility({
    order: input.order,
    productId: input.productId,
    returnQuantity: input.returnQuantity,
    policy,
    existingRequests: existing,
  });

  if (!eligibility.eligible) {
    return { data: null, error: eligibility.reason || 'Return not eligible.' };
  }

  const orderItem = input.order.items.find((it) => it.id === input.productId)!;
  const now = new Date().toISOString();
  const reqNum = `RET-${Math.floor(10000 + Math.random() * 90000)}`;
  const refundAmount = orderItem.price * input.returnQuantity;

  const created: ReturnRequest = {
    id: `ret-${Date.now()}`,
    requestNumber: reqNum,
    orderId: input.order.orderId,
    customerEmail: input.customerEmail.trim().toLowerCase(),
    customerName: input.order.customerName,
    customerPhone: input.order.phone,
    items: [
      {
        productId: orderItem.id,
        title: orderItem.title,
        packSize: orderItem.packSize,
        orderedQuantity: orderItem.quantity,
        returnQuantity: input.returnQuantity,
        unitPrice: orderItem.price,
        refundAmount,
      },
    ],
    reason: input.reason,
    description: input.description.trim(),
    supportingImages: input.supportingImages,
    status: 'Pending',
    requestedRefundAmount: refundAmount,
    refundConfirmed: false,
    history: [
      {
        id: `rh-${Date.now()}`,
        status: 'Pending',
        note: `Return requested by customer (${input.reason}).`,
        changedBy: 'customer',
        timestamp: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  saveReturnRequests([created, ...existing]);
  void syncReturnRequestToSupabase(created);
  return { data: created, error: null };
}

export async function adminUpdateReturnRequest(params: {
  id: string;
  nextStatus: ReturnStatus;
  adminNotes: string;
  adminResponse: string;
  refundConfirmed: boolean;
  isAdmin: boolean;
}): Promise<{ data: ReturnRequest | null; error: string | null }> {
  const policy = loadReturnPolicy();

  // Server check if available
  try {
    const resp = await fetch('/api/account/verify-refund-transition', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nextStatus: params.nextStatus,
        refundConfirmed: params.refundConfirmed,
        isAdmin: params.isAdmin,
        policy,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { allowed?: boolean; error?: string };
      if (!data.allowed) {
        return { data: null, error: data.error || 'Refund transition denied.' };
      }
    }
  } catch {
    // Fallback
  }

  const check = validateRefundTransition({
    nextStatus: params.nextStatus,
    refundConfirmed: params.refundConfirmed,
    isAdmin: params.isAdmin,
    policy,
  });
  if (!check.allowed) {
    return { data: null, error: check.error || 'Unauthorized transition.' };
  }

  const list = loadReturnRequests();
  const idx = list.findIndex((r) => r.id === params.id);
  if (idx === -1) return { data: null, error: 'Return request not found.' };

  const now = new Date().toISOString();
  const current = list[idx];
  const historyEntry = {
    id: `rh-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    status: params.nextStatus,
    note:
      params.adminResponse.trim() ||
      params.adminNotes.trim() ||
      `Status updated to ${params.nextStatus}.`,
    changedBy: 'admin',
    timestamp: now,
  };

  const updated: ReturnRequest = {
    ...current,
    status: params.nextStatus,
    adminNotes: params.adminNotes.trim(),
    adminResponse: params.adminResponse.trim(),
    refundConfirmed:
      params.nextStatus === 'Refunded' ? true : params.refundConfirmed || current.refundConfirmed,
    refundProcessedAt:
      params.nextStatus === 'Refunded' ? now : current.refundProcessedAt,
    history: [historyEntry, ...current.history],
    updatedAt: now,
  };

  list[idx] = updated;
  saveReturnRequests(list);
  void syncReturnRequestToSupabase(updated, historyEntry);
  return { data: updated, error: null };
}

async function syncReturnRequestToSupabase(
  req: ReturnRequest,
  newHistoryEntry?: ReturnRequest['history'][number]
): Promise<void> {
  const client = await getSupabaseClient();
  if (!client) return;
  try {
    await client.from('return_requests').upsert({
      id: req.id,
      request_number: req.requestNumber,
      order_code: req.orderId,
      customer_email: req.customerEmail,
      customer_name: req.customerName,
      customer_phone: req.customerPhone,
      reason: req.reason,
      description: req.description,
      supporting_images: req.supportingImages,
      status: req.status,
      requested_refund_amount: Math.round(req.requestedRefundAmount),
      refund_confirmed: req.refundConfirmed,
      refund_processed_at: req.refundProcessedAt ?? null,
      admin_notes: req.adminNotes ?? null,
      admin_response: req.adminResponse ?? null,
      updated_at: req.updatedAt,
    });
    if (newHistoryEntry) {
      await client.from('return_status_history').insert({
        id: newHistoryEntry.id,
        return_request_id: req.id,
        status: newHistoryEntry.status,
        note: newHistoryEntry.note,
        changed_by: newHistoryEntry.changedBy,
        created_at: newHistoryEntry.timestamp,
      });
    }
  } catch {
    // ignore if table not migrated yet
  }
}

export async function validateAndComputeReorder(
  order: OrderReceipt,
  catalogProducts: Product[]
): Promise<ReorderResult> {
  try {
    const resp = await fetch('/api/account/validate-reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderItems: order.items,
        catalogProducts,
      }),
    });
    if (resp.ok) {
      return (await resp.json()) as ReorderResult;
    }
  } catch {
    // Fallback to shared engine
  }
  return computeReorderPlan(order.items, catalogProducts);
}
