import type {
  CartItem,
  InvoiceRecord,
  OrderReceipt,
  Product,
  ReorderResult,
  ReturnPolicyConfig,
  ReturnReason,
  ReturnRequest,
  ReturnStatus,
} from '../types';

export const RETURN_REASONS: ReturnReason[] = [
  'Damaged / Broken Seal',
  'Wrong Item Delivered',
  'Missing Item / Quantity',
  'Quality Concern',
  'Order Cancelled Before Dispatch',
  'Other',
];

export const RETURN_STATUSES: ReturnStatus[] = [
  'Pending',
  'Return Requested',
  'Approved',
  'Product Received',
  'Refund Processing',
  'Refunded',
  'Rejected',
];

export function createDefaultReturnPolicy(): ReturnPolicyConfig {
  return {
    returnWindowDays: 14,
    allowPartialReturns: true,
    requireDescription: true,
    requireRefundConfirmation: true,
    enabled: true,
    updatedAt: new Date().toISOString(),
  };
}

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too Weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    length: boolean;
    upper: boolean;
    lower: boolean;
    number: boolean;
    symbol: boolean;
  };
  error: string | null;
} {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  const score = Math.min(4, Math.max(0, passed - 1)) as 0 | 1 | 2 | 3 | 4;
  const labels = ['Too Weak', 'Weak', 'Fair', 'Good', 'Strong'] as const;

  let error: string | null = null;
  if (!password) error = 'New password is required.';
  else if (!checks.length) error = 'Password must be at least 8 characters.';
  else if (!checks.upper || !checks.lower)
    error = 'Include both uppercase and lowercase letters.';
  else if (!checks.number) error = 'Include at least one digit (0-9).';

  return {
    score,
    label: password.length === 0 ? 'Too Weak' : labels[score],
    checks,
    error,
  };
}

export function generateInvoiceNumber(orderId: string): string {
  const clean = orderId.trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const year = new Date().getFullYear();
  return `INV-${year}-${clean}`;
}

export function buildInvoiceFromOrder(order: OrderReceipt): InvoiceRecord {
  const subtotal = order.subtotal;
  const shippingCharges = order.deliveryFee ?? 0;
  const discount = order.discount ?? 0;
  const tax = order.tax ?? 0;
  const grandTotal = order.total;
  const billingAddress = order.billingInfo ?? {
    name: order.customerName,
    phone: order.phone,
    city: order.city,
    address: order.address,
  };

  return {
    invoiceNumber: generateInvoiceNumber(order.orderId),
    orderId: order.orderId,
    invoiceDate: order.createdAt || new Date().toLocaleDateString(),
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.phone,
    billingAddress,
    shippingAddress: {
      name: order.customerName,
      phone: order.phone,
      address: order.address,
      city: order.city,
      province: order.province,
      country: order.country || 'Pakistan',
    },
    items: order.items,
    subtotal,
    shippingCharges,
    discount,
    tax,
    grandTotal,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus || 'pending',
  };
}

export function checkReturnEligibility(params: {
  order: OrderReceipt;
  productId: string;
  returnQuantity: number;
  policy: ReturnPolicyConfig;
  existingRequests: ReturnRequest[];
  now?: Date;
}): {
  eligible: boolean;
  reason?: string;
} {
  const { order, productId, returnQuantity, policy, existingRequests } = params;
  const now = params.now ?? new Date();

  if (!policy.enabled) {
    return {
      eligible: false,
      reason: 'Returns are currently paused by store policy.',
    };
  }

  const orderStatus = (order.status || '').toLowerCase();
  if (orderStatus === 'cancelled') {
    return {
      eligible: false,
      reason: 'Cancelled orders cannot have a new return request.',
    };
  }

  // Check return window (only reject if createdAt parses to a real date older than window)
  const parsedDate = Date.parse(order.createdAt);
  if (!Number.isNaN(parsedDate)) {
    const daysElapsed = Math.floor(
      (now.getTime() - parsedDate) / (1000 * 60 * 60 * 24)
    );
    if (daysElapsed > policy.returnWindowDays) {
      return {
        eligible: false,
        reason: `This order is past the ${policy.returnWindowDays}-day return policy window (${daysElapsed} days old).`,
      };
    }
  }

  const item = order.items.find((it) => it.id === productId);
  if (!item) {
    return {
      eligible: false,
      reason: 'Selected product was not found in this order.',
    };
  }

  if (returnQuantity < 1 || returnQuantity > item.quantity) {
    return {
      eligible: false,
      reason: `Return quantity must be between 1 and ${item.quantity}.`,
    };
  }

  if (!policy.allowPartialReturns && returnQuantity !== item.quantity) {
    return {
      eligible: false,
      reason: 'Store policy requires returning the full purchased quantity.',
    };
  }

  // Prevent duplicate active return requests for same order + product
  const duplicate = existingRequests.find(
    (req) =>
      req.orderId.toUpperCase() === order.orderId.toUpperCase() &&
      req.status !== 'Rejected' &&
      req.items.some((it) => it.productId === productId)
  );
  if (duplicate) {
    return {
      eligible: false,
      reason: `An active return request (${duplicate.requestNumber} — ${duplicate.status}) already exists for this item.`,
    };
  }

  return { eligible: true };
}

export function validateRefundTransition(params: {
  nextStatus: ReturnStatus;
  refundConfirmed: boolean;
  isAdmin: boolean;
  policy: ReturnPolicyConfig;
}): { allowed: boolean; error?: string } {
  const { nextStatus, refundConfirmed, isAdmin, policy } = params;
  if (!isAdmin) {
    return {
      allowed: false,
      error: 'Only authorized store administrators can update return statuses.',
    };
  }
  if (
    nextStatus === 'Refunded' &&
    policy.requireRefundConfirmation &&
    !refundConfirmed
  ) {
    return {
      allowed: false,
      error:
        'Cannot mark as Refunded until you explicitly confirm the refund payment has been processed.',
    };
  }
  return { allowed: true };
}

export function computeReorderPlan(
  orderItems: CartItem[],
  catalogProducts: Product[]
): ReorderResult {
  const catalogById = new Map(catalogProducts.map((p) => [p.id, p]));
  const addedItems: ReorderResult['addedItems'] = [];
  const skippedItems: ReorderResult['skippedItems'] = [];
  let priceChangedCount = 0;

  for (const prevItem of orderItems) {
    const liveProduct = catalogById.get(prevItem.id);
    if (!liveProduct) {
      skippedItems.push({
        title: prevItem.title,
        reason: 'Product is no longer available in the catalog.',
      });
      continue;
    }

    if (liveProduct.isUpcoming || liveProduct.stockStatus === 'upcoming') {
      skippedItems.push({
        title: liveProduct.title,
        reason: 'Product is currently upcoming and not yet available to order.',
      });
      continue;
    }

    const availableStock =
      typeof liveProduct.stockCount === 'number'
        ? Math.max(0, liveProduct.stockCount)
        : 99;

    if (availableStock === 0) {
      skippedItems.push({
        title: liveProduct.title,
        reason: 'Currently out of stock.',
      });
      continue;
    }

    const quantityAdded = Math.min(Math.max(1, prevItem.quantity), availableStock);
    const quantityCapped = quantityAdded < prevItem.quantity;
    const oldPrice = prevItem.price;
    const currentPrice = liveProduct.price;
    if (oldPrice !== currentPrice) priceChangedCount += 1;

    addedItems.push({
      item: {
        id: liveProduct.id,
        title: liveProduct.title,
        price: currentPrice, // ALWAYS live catalog price, never old order price
        originalPrice: liveProduct.originalPrice,
        quantity: quantityAdded,
        image: liveProduct.image,
        packSize: liveProduct.packSize,
      },
      oldPrice,
      currentPrice,
      quantityAdded,
      quantityCapped,
    });
  }

  return { addedItems, skippedItems, priceChangedCount };
}
