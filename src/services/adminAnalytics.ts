import type {
  AdminManagedCustomer,
  AdminSettings,
  DateRangePreset,
  OrderReceipt,
  Product,
  ReportGranularity,
  ReturnRequest,
} from '../types';

export function createDefaultAdminSettings(): AdminSettings {
  return {
    storeName: 'Karar Matab',
    contactEmail: 'support@kararmatab.com',
    contactPhone: '+92 300 0000000',
    currency: 'PKR',
    defaultLowStockThreshold: 5,
    taxRatePercent: 0,
    enableDarkModeDefault: false,
    updatedAt: new Date().toISOString(),
  };
}

export function parseOrderDate(value?: string): Date | null {
  if (!value) return null;
  const direct = Date.parse(value);
  if (!Number.isNaN(direct)) return new Date(direct);
  return null;
}

export function normalizeOrderBucket(
  order: OrderReceipt,
  returnedOrderIds?: Set<string>
): 'Pending' | 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered' | 'Cancelled' | 'Returned' {
  const code = (order.orderId || '').toUpperCase();
  if (returnedOrderIds && returnedOrderIds.has(code)) return 'Returned';
  const s = (order.status || '').toLowerCase();
  if (s.includes('cancel')) return 'Cancelled';
  if (s.includes('refund') || s.includes('return')) return 'Returned';
  if (s.includes('out for')) return 'Out for Delivery';
  if (s.includes('deliver')) return 'Delivered';
  if (s.includes('ship') || s.includes('dispatch')) return 'Shipped';
  if (s.includes('process') || s.includes('pack') || s.includes('confirm')) return 'Processing';
  return 'Pending';
}

export function getDateBounds(
  preset: DateRangePreset,
  customStart?: string,
  customEnd?: string,
  nowInput?: Date
): { start: Date | null; end: Date } {
  const now = nowInput ? new Date(nowInput) : new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (preset === 'all') return { start: null, end };
  if (preset === 'today') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }
  if (preset === 'custom') {
    const s = customStart ? new Date(`${customStart}T00:00:00`) : null;
    const e = customEnd ? new Date(`${customEnd}T23:59:59.999`) : end;
    return {
      start: s && !Number.isNaN(s.getTime()) ? s : null,
      end: !Number.isNaN(e.getTime()) ? e : end,
    };
  }

  const start = new Date(now);
  const days =
    preset === '7d' ? 6 : preset === '30d' ? 29 : preset === '90d' ? 89 : 364;
  start.setDate(start.getDate() - days);
  start.setHours(0, 0, 0, 0);
  return { start, end };
}

export function getPreviousBounds(
  start: Date | null,
  end: Date
): { start: Date | null; end: Date | null } {
  if (!start) return { start: null, end: null };
  const spanMs = Math.max(24 * 60 * 60 * 1000, end.getTime() - start.getTime() + 1);
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - spanMs + 1);
  return { start: prevStart, end: prevEnd };
}

export function filterOrdersByBounds(
  orders: OrderReceipt[],
  start: Date | null,
  end: Date | null
): OrderReceipt[] {
  return orders.filter((order) => {
    const d = parseOrderDate(order.createdAt);
    if (!d) return start === null;
    if (start && d < start) return false;
    if (end && d > end) return false;
    return true;
  });
}

export interface OrderBreakdown {
  total: number;
  pending: number;
  processing: number;
  shipped: number;
  outForDelivery: number;
  delivered: number;
  cancelled: number;
  returned: number;
}

export interface SalesAnalyticsSummary {
  totalSales: number;
  todaysSales: number;
  weeklySales: number;
  monthlySales: number;
  yearlySales: number;
  totalRevenue: number;
  netRevenue: number;
  confirmedRefunds: number;
  cashReceived: number;
  averageOrderValue: number;
  previousPeriodSales: number;
  salesGrowthPercent: number;
  previousPeriodOrders: number;
  ordersGrowthPercent: number;
  orderBreakdown: OrderBreakdown;
  validOrdersCount: number;
}

function pctChange(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function isCancelledOrder(order: OrderReceipt): boolean {
  return (order.status || '').toLowerCase().includes('cancel');
}

function sumConfirmedRefunds(
  returnRequests: ReturnRequest[],
  start: Date | null,
  end: Date | null
): number {
  return returnRequests.reduce((sum, req) => {
    if (req.status !== 'Refunded' || !req.refundConfirmed) return sum;
    const d = parseOrderDate(req.refundProcessedAt || req.updatedAt || req.createdAt);
    if (d && start && d < start) return sum;
    if (d && end && d > end) return sum;
    return sum + Math.max(0, Number(req.requestedRefundAmount || 0));
  }, 0);
}

export function computeSalesAnalytics(
  orders: OrderReceipt[],
  returnRequests: ReturnRequest[],
  preset: DateRangePreset = '30d',
  customStart?: string,
  customEnd?: string,
  nowInput?: Date
): SalesAnalyticsSummary {
  const now = nowInput ? new Date(nowInput) : new Date();
  const { start, end } = getDateBounds(preset, customStart, customEnd, now);
  const prevBounds = getPreviousBounds(start, end);

  const returnedOrderIds = new Set(
    returnRequests
      .filter((r) => r.status !== 'Rejected')
      .map((r) => r.orderId.toUpperCase())
  );

  const periodOrders = filterOrdersByBounds(orders, start, end);
  const prevOrders = prevBounds.start
    ? filterOrdersByBounds(orders, prevBounds.start, prevBounds.end)
    : [];

  const breakdown: OrderBreakdown = {
    total: periodOrders.length,
    pending: 0,
    processing: 0,
    shipped: 0,
    outForDelivery: 0,
    delivered: 0,
    cancelled: 0,
    returned: 0,
  };

  let totalSales = 0;
  let validOrdersCount = 0;
  let cashReceived = 0;

  for (const order of periodOrders) {
    const bucket = normalizeOrderBucket(order, returnedOrderIds);
    if (bucket === 'Pending') breakdown.pending += 1;
    else if (bucket === 'Processing') breakdown.processing += 1;
    else if (bucket === 'Shipped') breakdown.shipped += 1;
    else if (bucket === 'Out for Delivery') breakdown.outForDelivery += 1;
    else if (bucket === 'Delivered') breakdown.delivered += 1;
    else if (bucket === 'Cancelled') breakdown.cancelled += 1;
    else if (bucket === 'Returned') breakdown.returned += 1;

    if (!isCancelledOrder(order)) {
      const amount = Math.max(0, Number(order.total || 0));
      totalSales += amount;
      validOrdersCount += 1;
      if (order.paymentStatus === 'paid' || bucket === 'Delivered') {
        cashReceived += amount;
      }
    }
  }

  const confirmedRefunds = sumConfirmedRefunds(returnRequests, start, end);
  const netRevenue = Math.max(0, totalSales - confirmedRefunds);

  const prevValidOrders = prevOrders.filter((o) => !isCancelledOrder(o));
  const previousPeriodSales = prevValidOrders.reduce(
    (s, o) => s + Math.max(0, Number(o.total || 0)),
    0
  );

  // Rolling windows computed against all real orders
  const startToday = new Date(now);
  startToday.setHours(0, 0, 0, 0);
  const startWeek = new Date(now);
  startWeek.setDate(startWeek.getDate() - 6);
  startWeek.setHours(0, 0, 0, 0);
  const startMonth = new Date(now);
  startMonth.setDate(startMonth.getDate() - 29);
  startMonth.setHours(0, 0, 0, 0);
  const startYear = new Date(now);
  startYear.setDate(startYear.getDate() - 364);
  startYear.setHours(0, 0, 0, 0);

  let todaysSales = 0;
  let weeklySales = 0;
  let monthlySales = 0;
  let yearlySales = 0;

  for (const order of orders) {
    if (isCancelledOrder(order)) continue;
    const d = parseOrderDate(order.createdAt);
    if (!d) continue;
    const amt = Math.max(0, Number(order.total || 0));
    if (d >= startToday) todaysSales += amt;
    if (d >= startWeek) weeklySales += amt;
    if (d >= startMonth) monthlySales += amt;
    if (d >= startYear) yearlySales += amt;
  }

  const averageOrderValue =
    validOrdersCount > 0 ? Math.round(totalSales / validOrdersCount) : 0;

  return {
    totalSales,
    todaysSales,
    weeklySales,
    monthlySales,
    yearlySales,
    totalRevenue: totalSales,
    netRevenue,
    confirmedRefunds,
    cashReceived,
    averageOrderValue,
    previousPeriodSales,
    salesGrowthPercent: pctChange(totalSales, previousPeriodSales),
    previousPeriodOrders: prevValidOrders.length,
    ordersGrowthPercent: pctChange(validOrdersCount, prevValidOrders.length),
    orderBreakdown: breakdown,
    validOrdersCount,
  };
}

export interface RevenueReportRow {
  periodKey: string;
  label: string;
  ordersCount: number;
  grossSales: number;
  discounts: number;
  refunds: number;
  shippingRevenue: number;
  taxes: number;
  netRevenue: number;
  cashReceived: number;
}

export interface RevenueReportResult {
  rows: RevenueReportRow[];
  totals: {
    ordersCount: number;
    grossSales: number;
    discounts: number;
    refunds: number;
    shippingRevenue: number;
    taxes: number;
    netRevenue: number;
    cashReceived: number;
    profit: number | null;
    profitNote: string;
  };
}

function getBucketKeyAndLabel(date: Date, granularity: ReportGranularity): { key: string; label: string } {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');

  if (granularity === 'daily') {
    return {
      key: `${y}-${m}-${d}`,
      label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    };
  }
  if (granularity === 'weekly') {
    const startOfWeek = new Date(date);
    startOfWeek.setDate(date.getDate() - date.getDay());
    const wy = startOfWeek.getFullYear();
    const wm = String(startOfWeek.getMonth() + 1).padStart(2, '0');
    const wd = String(startOfWeek.getDate()).padStart(2, '0');
    return {
      key: `${wy}-${wm}-${wd}`,
      label: `Wk ${startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
    };
  }
  if (granularity === 'monthly') {
    return {
      key: `${y}-${m}`,
      label: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    };
  }
  return { key: `${y}`, label: `${y}` };
}

export function computeRevenueReport(
  orders: OrderReceipt[],
  returnRequests: ReturnRequest[],
  products: Product[],
  granularity: ReportGranularity,
  preset: DateRangePreset = '30d',
  customStart?: string,
  customEnd?: string,
  nowInput?: Date
): RevenueReportResult {
  const { start, end } = getDateBounds(preset, customStart, customEnd, nowInput);
  const periodOrders = filterOrdersByBounds(orders, start, end);
  const buckets = new Map<string, RevenueReportRow>();

  const productCostById = new Map(
    products.map((p) => [p.id, typeof p.costPrice === 'number' ? p.costPrice : null])
  );
  let hasAllCostData = periodOrders.length > 0;
  let totalCost = 0;

  for (const order of periodOrders) {
    if (isCancelledOrder(order)) continue;
    const d = parseOrderDate(order.createdAt) ?? new Date();
    const { key, label } = getBucketKeyAndLabel(d, granularity);
    const row = buckets.get(key) ?? {
      periodKey: key,
      label,
      ordersCount: 0,
      grossSales: 0,
      discounts: 0,
      refunds: 0,
      shippingRevenue: 0,
      taxes: 0,
      netRevenue: 0,
      cashReceived: 0,
    };

    const gross = Math.max(0, Number(order.subtotal || 0));
    const discount = Math.max(0, Number(order.discount || 0));
    const shipping = Math.max(0, Number(order.deliveryFee || 0));
    const tax = Math.max(0, Number(order.tax || 0));
    const total = Math.max(0, Number(order.total || 0));
    const delivered = (order.status || '').toLowerCase().includes('deliver');

    row.ordersCount += 1;
    row.grossSales += gross;
    row.discounts += discount;
    row.shippingRevenue += shipping;
    row.taxes += tax;
    row.netRevenue += total;
    if (order.paymentStatus === 'paid' || delivered) {
      row.cashReceived += total;
    }
    buckets.set(key, row);

    for (const item of order.items || []) {
      const unitCost = productCostById.get(item.id);
      if (unitCost === null || unitCost === undefined) {
        hasAllCostData = false;
      } else {
        totalCost += unitCost * Math.max(0, item.quantity || 0);
      }
    }
  }

  for (const req of returnRequests) {
    if (req.status !== 'Refunded' || !req.refundConfirmed) continue;
    const d = parseOrderDate(req.refundProcessedAt || req.updatedAt || req.createdAt);
    if (!d) continue;
    if (start && d < start) continue;
    if (end && d > end) continue;
    const { key, label } = getBucketKeyAndLabel(d, granularity);
    const row = buckets.get(key) ?? {
      periodKey: key,
      label,
      ordersCount: 0,
      grossSales: 0,
      discounts: 0,
      refunds: 0,
      shippingRevenue: 0,
      taxes: 0,
      netRevenue: 0,
      cashReceived: 0,
    };
    const amt = Math.max(0, Number(req.requestedRefundAmount || 0));
    row.refunds += amt;
    row.netRevenue = Math.max(0, row.netRevenue - amt);
    buckets.set(key, row);
  }

  const rows = Array.from(buckets.values()).sort((a, b) =>
    a.periodKey.localeCompare(b.periodKey)
  );

  const totals = rows.reduce(
    (acc, r) => ({
      ordersCount: acc.ordersCount + r.ordersCount,
      grossSales: acc.grossSales + r.grossSales,
      discounts: acc.discounts + r.discounts,
      refunds: acc.refunds + r.refunds,
      shippingRevenue: acc.shippingRevenue + r.shippingRevenue,
      taxes: acc.taxes + r.taxes,
      netRevenue: acc.netRevenue + r.netRevenue,
      cashReceived: acc.cashReceived + r.cashReceived,
    }),
    {
      ordersCount: 0,
      grossSales: 0,
      discounts: 0,
      refunds: 0,
      shippingRevenue: 0,
      taxes: 0,
      netRevenue: 0,
      cashReceived: 0,
    }
  );

  const validOrderPresent = totals.ordersCount > 0;
  const profit =
    validOrderPresent && hasAllCostData
      ? totals.netRevenue - totals.taxes - totals.shippingRevenue - totalCost
      : null;

  return {
    rows,
    totals: {
      ...totals,
      profit,
      profitNote:
        profit === null
          ? 'Profit is not calculated because product cost price data is missing for sold items. Add Cost Price in Products to enable true profit margins.'
          : 'Estimated profit = Net Revenue − Taxes − Shipping − Recorded Product Cost.',
    },
  };
}

export interface ChartDataPoint {
  key: string;
  label: string;
  sales: number;
  previousSales: number;
  revenue: number;
  orders: number;
  customers: number;
}

export function computeChartSeries(
  orders: OrderReceipt[],
  returnRequests: ReturnRequest[],
  granularity: ReportGranularity,
  preset: DateRangePreset = '30d',
  customStart?: string,
  customEnd?: string,
  nowInput?: Date
): ChartDataPoint[] {
  const { start, end } = getDateBounds(preset, customStart, customEnd, nowInput);
  const prevBounds = getPreviousBounds(start, end);
  const currentOrders = filterOrdersByBounds(orders, start, end);
  const previousOrders = prevBounds.start
    ? filterOrdersByBounds(orders, prevBounds.start, prevBounds.end)
    : [];

  const buckets = new Map<
    string,
    { label: string; sales: number; revenue: number; orders: number; customers: Set<string> }
  >();

  for (const order of currentOrders) {
    if (isCancelledOrder(order)) continue;
    const d = parseOrderDate(order.createdAt) ?? new Date();
    const { key, label } = getBucketKeyAndLabel(d, granularity);
    const entry = buckets.get(key) ?? {
      label,
      sales: 0,
      revenue: 0,
      orders: 0,
      customers: new Set<string>(),
    };
    const amt = Math.max(0, Number(order.total || 0));
    entry.sales += amt;
    entry.revenue += amt;
    entry.orders += 1;
    const cid = (order.customerEmail || order.phone || order.customerName || '').toLowerCase();
    if (cid) entry.customers.add(cid);
    buckets.set(key, entry);
  }

  for (const req of returnRequests) {
    if (req.status !== 'Refunded' || !req.refundConfirmed) continue;
    const d = parseOrderDate(req.refundProcessedAt || req.updatedAt || req.createdAt);
    if (!d) continue;
    if (start && d < start) continue;
    if (end && d > end) continue;
    const { key } = getBucketKeyAndLabel(d, granularity);
    const entry = buckets.get(key);
    if (entry) {
      entry.revenue = Math.max(0, entry.revenue - Math.max(0, req.requestedRefundAmount || 0));
    }
  }

  const prevTotals: number[] = [];
  if (previousOrders.length > 0) {
    const prevBuckets = new Map<string, number>();
    for (const order of previousOrders) {
      if (isCancelledOrder(order)) continue;
      const d = parseOrderDate(order.createdAt);
      if (!d) continue;
      const { key } = getBucketKeyAndLabel(d, granularity);
      prevBuckets.set(key, (prevBuckets.get(key) ?? 0) + Math.max(0, Number(order.total || 0)));
    }
    Array.from(prevBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([, v]) => prevTotals.push(v));
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, e], idx) => ({
      key,
      label: e.label,
      sales: e.sales,
      previousSales: prevTotals[idx] ?? 0,
      revenue: e.revenue,
      orders: e.orders,
      customers: e.customers.size,
    }));
}

export interface BestSellerRow {
  productId: string;
  name: string;
  image: string;
  category: string;
  unitsSold: number;
  totalSales: number;
  currentStock: number;
  sku: string;
}

export function computeBestSellingProducts(
  orders: OrderReceipt[],
  products: Product[],
  options: {
    category?: string;
    sortBy?: 'units' | 'revenue';
    preset?: DateRangePreset;
    customStart?: string;
    customEnd?: string;
    nowInput?: Date;
  } = {}
): BestSellerRow[] {
  const { category = 'All', sortBy = 'revenue', preset = 'all', customStart, customEnd, nowInput } = options;
  const { start, end } = getDateBounds(preset, customStart, customEnd, nowInput);
  const periodOrders = filterOrdersByBounds(orders, start, end);
  const productById = new Map(products.map((p) => [p.id, p]));
  const stats = new Map<string, BestSellerRow>();

  for (const order of periodOrders) {
    if (isCancelledOrder(order)) continue;
    for (const item of order.items || []) {
      const live = productById.get(item.id);
      const itemCategory = live?.category || 'Uncategorized';
      if (category !== 'All' && itemCategory !== category) continue;

      const existing = stats.get(item.id) ?? {
        productId: item.id,
        name: live?.title || item.title,
        image: live?.image || item.image || '',
        category: itemCategory,
        unitsSold: 0,
        totalSales: 0,
        currentStock: typeof live?.stockCount === 'number' ? live.stockCount : 0,
        sku: live?.sku || item.id.toUpperCase(),
      };
      const qty = Math.max(0, Number(item.quantity || 0));
      const price = Math.max(0, Number(item.price || 0));
      existing.unitsSold += qty;
      existing.totalSales += qty * price;
      stats.set(item.id, existing);
    }
  }

  return Array.from(stats.values()).sort((a, b) =>
    sortBy === 'units' ? b.unitsSold - a.unitsSold : b.totalSales - a.totalSales
  );
}

export interface LowStockAlertItem {
  productId: string;
  name: string;
  image: string;
  sku: string;
  category: string;
  stockCount: number;
  threshold: number;
  severity: 'out-of-stock' | 'low-stock';
}

export function computeLowStockAlerts(
  products: Product[],
  thresholdOverrides: Record<string, number> = {},
  defaultThreshold = 5
): LowStockAlertItem[] {
  const alerts: LowStockAlertItem[] = [];
  for (const p of products) {
    if (p.isUpcoming || p.stockStatus === 'upcoming' || p.isDigital) continue;
    const stock = typeof p.stockCount === 'number' ? Math.max(0, p.stockCount) : 0;
    const threshold =
      typeof thresholdOverrides[p.id] === 'number'
        ? thresholdOverrides[p.id]
        : typeof p.minStockThreshold === 'number'
        ? p.minStockThreshold
        : defaultThreshold;
    if (stock === 0) {
      alerts.push({
        productId: p.id,
        name: p.title,
        image: p.image,
        sku: p.sku || p.id.toUpperCase(),
        category: p.category,
        stockCount: 0,
        threshold,
        severity: 'out-of-stock',
      });
    } else if (stock <= threshold) {
      alerts.push({
        productId: p.id,
        name: p.title,
        image: p.image,
        sku: p.sku || p.id.toUpperCase(),
        category: p.category,
        stockCount: stock,
        threshold,
        severity: 'low-stock',
      });
    }
  }
  return alerts.sort((a, b) => a.stockCount - b.stockCount);
}

export interface EnrichedCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  accountStatus: 'active' | 'suspended' | 'blocked';
  adminNotes: string;
  registeredAt: string;
  ordersCount: number;
  lifetimeSpending: number;
  lastOrderDate: string;
  orders: OrderReceipt[];
}

export interface CustomerAnalyticsResult {
  totalCustomers: number;
  newCustomers: number;
  activeCustomers: number;
  returningCustomers: number;
  customers: EnrichedCustomer[];
}

export function computeCustomerAnalytics(
  orders: OrderReceipt[],
  managedCustomers: AdminManagedCustomer[] = [],
  preset: DateRangePreset = '30d',
  customStart?: string,
  customEnd?: string,
  nowInput?: Date
): CustomerAnalyticsResult {
  const { start, end } = getDateBounds(preset, customStart, customEnd, nowInput);
  const byKey = new Map<string, EnrichedCustomer>();

  for (const mc of managedCustomers) {
    const key = mc.email.trim().toLowerCase() || mc.phone.trim();
    if (!key) continue;
    byKey.set(key, {
      id: mc.id,
      name: mc.fullName,
      email: mc.email,
      phone: mc.phone,
      city: mc.city,
      address: mc.address,
      accountStatus: mc.accountStatus,
      adminNotes: mc.adminNotes,
      registeredAt: mc.createdAt,
      ordersCount: 0,
      lifetimeSpending: 0,
      lastOrderDate: '',
      orders: [],
    });
  }

  for (const order of orders) {
    const email = (order.customerEmail || '').trim().toLowerCase();
    const key = email || (order.phone || '').trim() || order.customerName.trim().toLowerCase();
    if (!key) continue;
    const existing = byKey.get(key) ?? {
      id: `cust-${key.replace(/[^a-z0-9]/g, '').slice(0, 16)}`,
      name: order.customerName,
      email: order.customerEmail || '',
      phone: order.phone,
      city: order.city,
      address: order.address,
      accountStatus: 'active' as const,
      adminNotes: '',
      registeredAt: order.createdAt,
      ordersCount: 0,
      lifetimeSpending: 0,
      lastOrderDate: order.createdAt,
      orders: [],
    };
    existing.orders.push(order);
    existing.ordersCount += 1;
    if (!isCancelledOrder(order)) {
      existing.lifetimeSpending += Math.max(0, Number(order.total || 0));
    }
    const dOrder = parseOrderDate(order.createdAt);
    const dReg = parseOrderDate(existing.registeredAt);
    const dLast = parseOrderDate(existing.lastOrderDate);
    if (dOrder && (!dReg || dOrder < dReg)) existing.registeredAt = order.createdAt;
    if (dOrder && (!dLast || dOrder > dLast)) existing.lastOrderDate = order.createdAt;
    byKey.set(key, existing);
  }

  const customers = Array.from(byKey.values()).sort(
    (a, b) => b.lifetimeSpending - a.lifetimeSpending
  );

  let newCustomers = 0;
  let activeCustomers = 0;
  let returningCustomers = 0;

  for (const c of customers) {
    if (c.ordersCount > 1) returningCustomers += 1;
    if (c.accountStatus === 'active' && c.ordersCount > 0) activeCustomers += 1;
    const dReg = parseOrderDate(c.registeredAt);
    if (!start || (dReg && dReg >= start && dReg <= end)) {
      newCustomers += 1;
    }
  }

  return {
    totalCustomers: customers.length,
    newCustomers,
    activeCustomers,
    returningCustomers,
    customers,
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(headers: string[], rows: (string | number)[][]): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return lines.join('\r\n');
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildExcelXmlContent(
  sheetName: string,
  headers: string[],
  rows: (string | number)[][]
): string {
  const headerCells = headers
    .map((h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`)
    .join('');
  const bodyRows = rows
    .map((r) => {
      const cells = r
        .map((val) => {
          const type = typeof val === 'number' && Number.isFinite(val) ? 'Number' : 'String';
          return `<Cell><Data ss:Type="${type}">${escapeXml(val)}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="${escapeXml(sheetName.slice(0, 31))}">
  <Table>
   <Row>${headerCells}</Row>
   ${bodyRows}
  </Table>
 </Worksheet>
</Workbook>`;
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
