import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  computeBestSellingProducts,
  computeChartSeries,
  computeCustomerAnalytics,
  computeLowStockAlerts,
  computeSalesAnalytics,
} from '../services/adminAnalytics';
import type {
  AdminManagedCustomer,
  AdminSectionId,
  DateRangePreset,
  OrderReceipt,
  Product,
  ReportGranularity,
  ReturnRequest,
} from '../types';
import {
  CustomerGrowthChart,
  OrderStatusPieChart,
  OrdersTrendChart,
  ProductPerformanceChart,
  SalesRevenueChart,
} from './AdminCharts';
import { ResilientImage } from './ResilientImage';

interface AdminOverviewPanelProps {
  mode: 'overview' | 'analytics';
  orders: OrderReceipt[];
  products: Product[];
  returnRequests: ReturnRequest[];
  managedCustomers: AdminManagedCustomer[];
  thresholdOverrides: Record<string, number>;
  defaultLowStockThreshold: number;
  darkMode: boolean;
  onNavigateSection: (section: AdminSectionId) => void;
}

const PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
  { id: '12m', label: '1 Year' },
  { id: 'all', label: 'All Time' },
  { id: 'custom', label: 'Custom' },
];

export const AdminOverviewPanel: React.FC<AdminOverviewPanelProps> = ({
  mode,
  orders,
  products,
  returnRequests,
  managedCustomers,
  thresholdOverrides,
  defaultLowStockThreshold,
  darkMode,
  onNavigateSection,
}) => {
  const [preset, setPreset] = useState<DateRangePreset>('30d');
  const [granularity, setGranularity] = useState<ReportGranularity>('daily');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const sales = useMemo(
    () => computeSalesAnalytics(orders, returnRequests, preset, customStart, customEnd),
    [orders, returnRequests, preset, customStart, customEnd]
  );

  const chartSeries = useMemo(
    () => computeChartSeries(orders, returnRequests, granularity, preset, customStart, customEnd),
    [orders, returnRequests, granularity, preset, customStart, customEnd]
  );

  const bestSellers = useMemo(
    () => computeBestSellingProducts(orders, products, { preset, customStart, customEnd }),
    [orders, products, preset, customStart, customEnd]
  );

  const lowStock = useMemo(
    () => computeLowStockAlerts(products, thresholdOverrides, defaultLowStockThreshold),
    [products, thresholdOverrides, defaultLowStockThreshold]
  );

  const customerStats = useMemo(
    () => computeCustomerAnalytics(orders, managedCustomers, preset, customStart, customEnd),
    [orders, managedCustomers, preset, customStart, customEnd]
  );

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);
  const recentCustomers = useMemo(
    () =>
      [...customerStats.customers]
        .sort((a, b) => Date.parse(b.registeredAt) - Date.parse(a.registeredAt))
        .slice(0, 5),
    [customerStats.customers]
  );

  const cardClass = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#dcece3] text-[#101f16]';
  const mutedText = darkMode ? 'text-slate-400' : 'text-[#526558]';

  const growthPositive = sales.salesGrowthPercent >= 0;

  return (
    <div className="p-5 sm:p-7 flex flex-col gap-6 overflow-y-auto">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                preset === p.id
                  ? 'bg-[#054223] text-white'
                  : darkMode
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-[#eff8f3] text-[#1e3d2b] hover:bg-[#dff0e6]'
              }`}
            >
              {p.label}
            </button>
          ))}
          {preset === 'custom' ? (
            <div className="flex items-center gap-2 ml-1">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className={`px-2 py-1 rounded-lg border text-xs ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-[#cbe5d5] text-[#101f16]'
                }`}
              />
              <span className={`text-xs ${mutedText}`}>to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className={`px-2 py-1 rounded-lg border text-xs ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-[#cbe5d5] text-[#101f16]'
                }`}
              />
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          {(['daily', 'weekly', 'monthly', 'yearly'] as ReportGranularity[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGranularity(g)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize border transition-colors ${
                granularity === g
                  ? 'bg-[#f6c431] border-[#e0b024] text-[#101f16]'
                  : darkMode
                  ? 'border-slate-700 text-slate-400 hover:text-white'
                  : 'border-[#d6ebd9] text-[#526558] hover:bg-[#f4faf6]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className={`p-4 rounded-2xl border shadow-xs flex flex-col gap-2 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${mutedText}`}>Net Revenue</span>
            <DollarSign className="w-4 h-4 text-[#054223]" />
          </div>
          <div className="text-2xl font-extrabold tabular-nums">
            Rs. {sales.netRevenue.toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[11px] font-bold">
            {growthPositive ? (
              <span className="inline-flex items-center text-emerald-600">
                <ArrowUpRight className="w-3.5 h-3.5" />
                {sales.salesGrowthPercent}%
              </span>
            ) : (
              <span className="inline-flex items-center text-rose-600">
                <ArrowDownRight className="w-3.5 h-3.5" />
                {Math.abs(sales.salesGrowthPercent)}%
              </span>
            )}
            <span className={mutedText}>vs prev period</span>
          </div>
        </div>

        <div className={`p-4 rounded-2xl border shadow-xs flex flex-col gap-2 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${mutedText}`}>Orders (Selected Range)</span>
            <ShoppingCart className="w-4 h-4 text-[#054223]" />
          </div>
          <div className="text-2xl font-extrabold tabular-nums">
            {sales.orderBreakdown.total}
          </div>
          <div className={`text-[11px] font-medium ${mutedText}`}>
            {sales.orderBreakdown.pending} pending · {sales.orderBreakdown.delivered} delivered
          </div>
        </div>

        <div className={`p-4 rounded-2xl border shadow-xs flex flex-col gap-2 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${mutedText}`}>Average Order Value</span>
            <TrendingUp className="w-4 h-4 text-[#f6c431]" />
          </div>
          <div className="text-2xl font-extrabold tabular-nums">
            Rs. {sales.averageOrderValue.toLocaleString()}
          </div>
          <div className={`text-[11px] font-medium ${mutedText}`}>
            Cash received: Rs. {sales.cashReceived.toLocaleString()}
          </div>
        </div>

        <div className={`p-4 rounded-2xl border shadow-xs flex flex-col gap-2 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${mutedText}`}>Customers</span>
            <Users className="w-4 h-4 text-[#054223]" />
          </div>
          <div className="text-2xl font-extrabold tabular-nums">
            {customerStats.totalCustomers}
          </div>
          <div className={`text-[11px] font-medium ${mutedText}`}>
            {customerStats.newCustomers} new · {customerStats.returningCustomers} returning
          </div>
        </div>
      </div>

      {/* Rolling Window Sales Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Today's Sales", value: sales.todaysSales },
          { label: '7-Day Sales', value: sales.weeklySales },
          { label: '30-Day Sales', value: sales.monthlySales },
          { label: 'Yearly Sales', value: sales.yearlySales },
        ].map((item) => (
          <div key={item.label} className={`px-4 py-3 rounded-xl border ${cardClass}`}>
            <div className={`text-[11px] font-semibold ${mutedText}`}>{item.label}</div>
            <div className="text-lg font-extrabold tabular-nums mt-0.5">
              Rs. {item.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className={`xl:col-span-2 p-5 rounded-2xl border ${cardClass}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-extrabold">Revenue vs Previous Period</h3>
              <p className={`text-[11px] ${mutedText}`}>
                Real net revenue after confirmed refunds ({granularity})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('reports')}
              className="text-xs font-bold text-[#054223] hover:underline"
            >
              Full Report →
            </button>
          </div>
          <SalesRevenueChart data={chartSeries} darkMode={darkMode} />
        </div>

        <div className={`p-5 rounded-2xl border ${cardClass}`}>
          <h3 className="text-sm font-extrabold mb-1">Order Status Breakdown</h3>
          <p className={`text-[11px] mb-3 ${mutedText}`}>
            {sales.orderBreakdown.cancelled} cancelled · {sales.orderBreakdown.returned} returned
          </p>
          <OrderStatusPieChart breakdown={sales.orderBreakdown} darkMode={darkMode} />
        </div>
      </div>

      {mode === 'analytics' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className={`p-5 rounded-2xl border ${cardClass}`}>
            <h3 className="text-sm font-extrabold mb-1">Orders Volume</h3>
            <p className={`text-[11px] mb-4 ${mutedText}`}>Valid orders placed per period</p>
            <OrdersTrendChart data={chartSeries} darkMode={darkMode} />
          </div>
          <div className={`p-5 rounded-2xl border ${cardClass}`}>
            <h3 className="text-sm font-extrabold mb-1">Active Buyer Growth</h3>
            <p className={`text-[11px] mb-4 ${mutedText}`}>Unique buyers ordering per period</p>
            <CustomerGrowthChart data={chartSeries} darkMode={darkMode} />
          </div>
          <div className={`xl:col-span-2 p-5 rounded-2xl border ${cardClass}`}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-extrabold">Top Product Performance</h3>
                <p className={`text-[11px] ${mutedText}`}>Ranked by real order item revenue</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('best-sellers')}
                className="text-xs font-bold text-[#054223] hover:underline"
              >
                View All Best Sellers →
              </button>
            </div>
            <ProductPerformanceChart products={bestSellers} darkMode={darkMode} />
          </div>
        </div>
      ) : (
        /* Overview Tables Row */
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Recent Orders */}
          <div className={`p-5 rounded-2xl border ${cardClass}`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold">Recent Orders</h3>
              <button
                type="button"
                onClick={() => onNavigateSection('orders')}
                className="text-xs font-bold text-[#054223] hover:underline"
              >
                Manage All →
              </button>
            </div>
            {recentOrders.length === 0 ? (
              <p className={`text-xs py-6 text-center ${mutedText}`}>No orders placed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b ${darkMode ? 'border-slate-800 text-slate-400' : 'border-[#edf4f0] text-[#526558]'}`}>
                      <th className="text-left py-2 font-bold">Order ID</th>
                      <th className="text-left py-2 font-bold">Customer</th>
                      <th className="text-left py-2 font-bold">Status</th>
                      <th className="text-right py-2 font-bold">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((o) => (
                      <tr
                        key={o.orderId}
                        className={`border-b last:border-b-0 ${darkMode ? 'border-slate-800/70' : 'border-[#f1f6f3]'}`}
                      >
                        <td className="py-2.5 font-bold tabular-nums">{o.orderId}</td>
                        <td className="py-2.5 truncate max-w-[140px]">{o.customerName}</td>
                        <td className="py-2.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#e3f4ec] text-[#054223]">
                            {o.status || 'Pending'}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-bold tabular-nums">
                          Rs. {Number(o.total || 0).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Low Stock Alerts & Top Products */}
          <div className="flex flex-col gap-5">
            <div className={`p-5 rounded-2xl border ${cardClass}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Low Stock Alerts ({lowStock.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateSection('low-stock')}
                  className="text-xs font-bold text-[#054223] hover:underline"
                >
                  Restock →
                </button>
              </div>
              {lowStock.length === 0 ? (
                <p className={`text-xs py-3 ${mutedText}`}>
                  All active products are above their minimum stock threshold.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {lowStock.slice(0, 4).map((item) => (
                    <div
                      key={item.productId}
                      className={`flex items-center justify-between p-2.5 rounded-xl border ${
                        darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-amber-50/60 border-amber-200/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ResilientImage
                          src={item.image}
                          alt={item.name}
                          className="w-9 h-9 rounded-lg object-cover shrink-0"
                          fallbackLabel="KM"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{item.name}</div>
                          <div className={`text-[10px] ${mutedText}`}>
                            SKU: {item.sku} · Min: {item.threshold}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                          item.severity === 'out-of-stock'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.stockCount === 0 ? 'Out of stock' : `${item.stockCount} left`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`p-5 rounded-2xl border ${cardClass}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#054223]" />
                  Top Selling Products
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateSection('best-sellers')}
                  className="text-xs font-bold text-[#054223] hover:underline"
                >
                  See All →
                </button>
              </div>
              {bestSellers.length === 0 ? (
                <p className={`text-xs py-2 ${mutedText}`}>No completed order items yet.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {bestSellers.slice(0, 3).map((b) => (
                    <div key={b.productId} className="flex items-center justify-between text-xs">
                      <span className="font-bold truncate pr-2">{b.name}</span>
                      <span className={`tabular-nums shrink-0 ${mutedText}`}>
                        {b.unitsSold} sold · Rs. {b.totalSales.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Customers */}
          <div className={`xl:col-span-2 p-5 rounded-2xl border ${cardClass}`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold">Recent Customer Activity</h3>
              <button
                type="button"
                onClick={() => onNavigateSection('customers')}
                className="text-xs font-bold text-[#054223] hover:underline"
              >
                Manage Customers →
              </button>
            </div>
            {recentCustomers.length === 0 ? (
              <p className={`text-xs py-4 text-center ${mutedText}`}>No customer records yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {recentCustomers.map((c) => (
                  <div
                    key={c.id}
                    className={`p-3 rounded-xl border ${
                      darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-[#f7fbf8] border-[#e0efe6]'
                    }`}
                  >
                    <div className="text-xs font-extrabold truncate">{c.name}</div>
                    <div className={`text-[10px] truncate ${mutedText}`}>{c.email || c.phone}</div>
                    <div className="mt-2 text-[11px] font-bold text-[#054223] tabular-nums">
                      Rs. {c.lifetimeSpending.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
