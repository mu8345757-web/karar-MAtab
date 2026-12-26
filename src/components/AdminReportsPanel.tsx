import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Info,
  Printer,
  TrendingUp,
} from 'lucide-react';
import {
  buildCsvContent,
  buildExcelXmlContent,
  computeBestSellingProducts,
  computeRevenueReport,
  triggerFileDownload,
} from '../services/adminAnalytics';
import { logAdminActivity } from '../services/adminDashboardService';
import type {
  DateRangePreset,
  OrderReceipt,
  Product,
  ReportGranularity,
  ReturnRequest,
} from '../types';
import { ResilientImage } from './ResilientImage';

interface AdminReportsPanelProps {
  mode: 'reports' | 'best-sellers';
  orders: OrderReceipt[];
  products: Product[];
  returnRequests: ReturnRequest[];
  darkMode: boolean;
  actorEmail: string;
}

export const AdminReportsPanel: React.FC<AdminReportsPanelProps> = ({
  mode,
  orders,
  products,
  returnRequests,
  darkMode,
  actorEmail,
}) => {
  const [granularity, setGranularity] = useState<ReportGranularity>('monthly');
  const [preset, setPreset] = useState<DateRangePreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'units' | 'revenue'>('revenue');

  const report = useMemo(
    () =>
      computeRevenueReport(
        orders,
        returnRequests,
        products,
        granularity,
        preset,
        customStart,
        customEnd
      ),
    [orders, returnRequests, products, granularity, preset, customStart, customEnd]
  );

  const bestSellers = useMemo(
    () =>
      computeBestSellingProducts(orders, products, {
        category: categoryFilter,
        sortBy,
        preset,
        customStart,
        customEnd,
      }),
    [orders, products, categoryFilter, sortBy, preset, customStart, customEnd]
  );

  const cardClass = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#dcece3] text-[#101f16]';
  const mutedText = darkMode ? 'text-slate-400' : 'text-[#526558]';

  const handleExportCsv = async () => {
    const headers = [
      'Period',
      'Orders',
      'Gross Sales (PKR)',
      'Discounts (PKR)',
      'Confirmed Refunds (PKR)',
      'Shipping Revenue (PKR)',
      'Taxes (PKR)',
      'Net Revenue (PKR)',
      'Cash Received (PKR)',
    ];
    const rows = report.rows.map((r) => [
      r.label,
      r.ordersCount,
      r.grossSales,
      r.discounts,
      r.refunds,
      r.shippingRevenue,
      r.taxes,
      r.netRevenue,
      r.cashReceived,
    ]);
    triggerFileDownload(
      buildCsvContent(headers, rows),
      `karar-matab-revenue-${granularity}.csv`,
      'text/csv;charset=utf-8;'
    );
    await logAdminActivity({
      actorEmail,
      action: 'REPORT_EXPORTED_CSV',
      entityType: 'report',
      entityId: granularity,
      summary: `Exported ${granularity} revenue report as CSV (${rows.length} rows)`,
    });
  };

  const handleExportExcel = async () => {
    const headers = [
      'Period',
      'Orders',
      'Gross Sales',
      'Discounts',
      'Refunds',
      'Shipping Revenue',
      'Taxes',
      'Net Revenue',
      'Cash Received',
    ];
    const rows = report.rows.map((r) => [
      r.label,
      r.ordersCount,
      r.grossSales,
      r.discounts,
      r.refunds,
      r.shippingRevenue,
      r.taxes,
      r.netRevenue,
      r.cashReceived,
    ]);
    triggerFileDownload(
      buildExcelXmlContent('Revenue Report', headers, rows),
      `karar-matab-revenue-${granularity}.xls`,
      'application/vnd.ms-excel'
    );
    await logAdminActivity({
      actorEmail,
      action: 'REPORT_EXPORTED_EXCEL',
      entityType: 'report',
      entityId: granularity,
      summary: `Exported ${granularity} revenue report as Excel (${rows.length} rows)`,
    });
  };

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  if (mode === 'best-sellers') {
    return (
      <div className="p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-white border-[#cbe5d5] text-[#101f16]'
              }`}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as DateRangePreset)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-white border-[#cbe5d5] text-[#101f16]'
              }`}
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="12m">Last 12 Months</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSortBy('revenue')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                sortBy === 'revenue'
                  ? 'bg-[#054223] text-white'
                  : darkMode
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-[#eff8f3] text-[#054223]'
              }`}
            >
              Sort by Revenue
            </button>
            <button
              type="button"
              onClick={() => setSortBy('units')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                sortBy === 'units'
                  ? 'bg-[#054223] text-white'
                  : darkMode
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-[#eff8f3] text-[#054223]'
              }`}
            >
              Sort by Units Sold
            </button>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border overflow-x-auto ${cardClass}`}>
          {bestSellers.length === 0 ? (
            <p className={`text-xs py-10 text-center ${mutedText}`}>
              No valid product sales recorded for the selected filters.
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr
                  className={`border-b ${
                    darkMode ? 'border-slate-800 text-slate-400' : 'border-[#edf4f0] text-[#526558]'
                  }`}
                >
                  <th className="text-left py-2.5 font-bold">#</th>
                  <th className="text-left py-2.5 font-bold">Product</th>
                  <th className="text-left py-2.5 font-bold">Category</th>
                  <th className="text-right py-2.5 font-bold">Units Sold</th>
                  <th className="text-right py-2.5 font-bold">Total Sales</th>
                  <th className="text-right py-2.5 font-bold">Current Stock</th>
                </tr>
              </thead>
              <tbody>
                {bestSellers.map((row, idx) => (
                  <tr
                    key={row.productId}
                    className={`border-b last:border-b-0 ${
                      darkMode ? 'border-slate-800/70' : 'border-[#f1f6f3]'
                    }`}
                  >
                    <td className="py-3 font-extrabold tabular-nums">#{idx + 1}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <ResilientImage
                          src={row.image}
                          alt={row.name}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                          fallbackLabel="KM"
                        />
                        <div>
                          <div className="font-bold">{row.name}</div>
                          <div className={`text-[10px] ${mutedText}`}>
                            ID: {row.productId} · SKU: {row.sku}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">{row.category}</td>
                    <td className="py-3 text-right font-bold tabular-nums">{row.unitsSold}</td>
                    <td className="py-3 text-right font-extrabold text-[#054223] tabular-nums">
                      Rs. {row.totalSales.toLocaleString()}
                    </td>
                    <td className="py-3 text-right tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          row.currentStock <= 5
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-[#e3f4ec] text-[#054223]'
                        }`}
                      >
                        {row.currentStock}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto">
      {/* Controls & Export Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['daily', 'weekly', 'monthly', 'yearly'] as ReportGranularity[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGranularity(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                granularity === g
                  ? 'bg-[#054223] text-white'
                  : darkMode
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-[#eff8f3] text-[#054223]'
              }`}
            >
              {g}
            </button>
          ))}
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as DateRangePreset)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold ${
              darkMode
                ? 'bg-slate-800 border-slate-700 text-slate-100'
                : 'bg-white border-[#cbe5d5] text-[#101f16]'
            }`}
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="12m">Last 12 Months</option>
            <option value="custom">Custom Range</option>
          </select>
          {preset === 'custom' ? (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2 py-1 rounded-lg border text-xs"
              />
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2 py-1 rounded-lg border text-xs"
              />
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#eff8f3] hover:bg-[#dff0e6] text-[#054223] border border-[#cbe5d5] text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#054223] hover:bg-[#04321a] text-white text-xs font-bold"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f6c431] hover:bg-[#e0b024] text-[#101f16] text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Gross Sales', value: report.totals.grossSales },
          { label: 'Discounts', value: report.totals.discounts },
          { label: 'Confirmed Refunds', value: report.totals.refunds },
          { label: 'Shipping Revenue', value: report.totals.shippingRevenue },
          { label: 'Taxes', value: report.totals.taxes },
          { label: 'Net Revenue', value: report.totals.netRevenue },
          { label: 'Cash Received', value: report.totals.cashReceived },
          {
            label: 'Estimated Profit',
            value: report.totals.profit,
          },
        ].map((m) => (
          <div key={m.label} className={`p-3.5 rounded-xl border ${cardClass}`}>
            <div className={`text-[11px] font-semibold ${mutedText}`}>{m.label}</div>
            <div className="text-lg font-extrabold tabular-nums mt-0.5">
              {m.value === null ? 'N/A' : `Rs. ${m.value.toLocaleString()}`}
            </div>
          </div>
        ))}
      </div>

      {/* Honest Profit Note */}
      <div
        className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border text-xs ${
          darkMode
            ? 'bg-slate-900 border-slate-700 text-slate-300'
            : 'bg-blue-50/70 border-blue-200 text-blue-900'
        }`}
      >
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Revenue vs Profit vs Cash Received:</strong> {report.totals.profitNote}
        </span>
      </div>

      {/* Report Table */}
      <div className={`p-5 rounded-2xl border overflow-x-auto ${cardClass}`}>
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-[#054223]" />
          <h3 className="text-sm font-extrabold capitalize">
            {granularity} Revenue Breakdown
          </h3>
        </div>
        {report.rows.length === 0 ? (
          <p className={`text-xs py-10 text-center ${mutedText}`}>
            No order transactions found in this period.
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr
                className={`border-b ${
                  darkMode ? 'border-slate-800 text-slate-400' : 'border-[#edf4f0] text-[#526558]'
                }`}
              >
                <th className="text-left py-2.5 font-bold">Period</th>
                <th className="text-right py-2.5 font-bold">Orders</th>
                <th className="text-right py-2.5 font-bold">Gross</th>
                <th className="text-right py-2.5 font-bold">Discounts</th>
                <th className="text-right py-2.5 font-bold">Refunds</th>
                <th className="text-right py-2.5 font-bold">Shipping</th>
                <th className="text-right py-2.5 font-bold">Taxes</th>
                <th className="text-right py-2.5 font-bold">Net Revenue</th>
                <th className="text-right py-2.5 font-bold">Cash Rec.</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r) => (
                <tr
                  key={r.periodKey}
                  className={`border-b last:border-b-0 ${
                    darkMode ? 'border-slate-800/70' : 'border-[#f1f6f3]'
                  }`}
                >
                  <td className="py-2.5 font-bold">{r.label}</td>
                  <td className="py-2.5 text-right tabular-nums">{r.ordersCount}</td>
                  <td className="py-2.5 text-right tabular-nums">
                    Rs. {r.grossSales.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-amber-600">
                    -Rs. {r.discounts.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-rose-600">
                    -Rs. {r.refunds.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">
                    Rs. {r.shippingRevenue.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">
                    Rs. {r.taxes.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right font-extrabold tabular-nums">
                    Rs. {r.netRevenue.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right font-semibold text-emerald-600 tabular-nums">
                    Rs. {r.cashReceived.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
