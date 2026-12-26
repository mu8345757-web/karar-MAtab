import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Save,
  Search,
} from 'lucide-react';
import { computeLowStockAlerts } from '../services/adminAnalytics';
import { logAdminActivity } from '../services/adminDashboardService';
import type { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface AdminInventoryAlertsPanelProps {
  mode: 'inventory' | 'low-stock';
  products: Product[];
  thresholdOverrides: Record<string, number>;
  defaultLowStockThreshold: number;
  darkMode: boolean;
  actorEmail: string;
  onSaveThreshold: (productId: string, threshold: number) => void;
  onUpdateProduct?: (product: Product) => void;
}

export const AdminInventoryAlertsPanel: React.FC<AdminInventoryAlertsPanelProps> = ({
  mode,
  products,
  thresholdOverrides,
  defaultLowStockThreshold,
  darkMode,
  actorEmail,
  onSaveThreshold,
  onUpdateProduct,
}) => {
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>(
    mode === 'low-stock' ? 'low' : 'all'
  );
  const [draftStocks, setDraftStocks] = useState<Record<string, string>>({});
  const [draftThresholds, setDraftThresholds] = useState<Record<string, string>>({});
  const [draftCosts, setDraftCosts] = useState<Record<string, string>>({});
  const [bulkDelta, setBulkDelta] = useState('10');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const alerts = useMemo(
    () => computeLowStockAlerts(products, thresholdOverrides, defaultLowStockThreshold),
    [products, thresholdOverrides, defaultLowStockThreshold]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (p.isUpcoming || p.stockStatus === 'upcoming' || p.isDigital) return false;
      const stock = typeof p.stockCount === 'number' ? p.stockCount : 0;
      const thr =
        thresholdOverrides[p.id] ?? p.minStockThreshold ?? defaultLowStockThreshold;
      if (stockFilter === 'out' && stock > 0) return false;
      if (stockFilter === 'low' && stock > thr) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, stockFilter, thresholdOverrides, defaultLowStockThreshold]);

  const cardClass = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#dcece3] text-[#101f16]';
  const mutedText = darkMode ? 'text-slate-400' : 'text-[#526558]';

  const handleSaveRow = async (product: Product) => {
    const nextStock = Math.max(
      0,
      Math.floor(
        Number(
          draftStocks[product.id] !== undefined
            ? draftStocks[product.id]
            : product.stockCount ?? 0
        )
      )
    );
    const currentThr =
      thresholdOverrides[product.id] ?? product.minStockThreshold ?? defaultLowStockThreshold;
    const nextThr = Math.max(
      0,
      Math.floor(
        Number(
          draftThresholds[product.id] !== undefined
            ? draftThresholds[product.id]
            : currentThr
        )
      )
    );
    const rawCost = draftCosts[product.id];
    const nextCost =
      rawCost !== undefined && rawCost.trim() !== ''
        ? Math.max(0, Math.floor(Number(rawCost)))
        : product.costPrice;

    onSaveThreshold(product.id, nextThr);
    if (onUpdateProduct) {
      onUpdateProduct({
        ...product,
        stockCount: nextStock,
        minStockThreshold: nextThr,
        costPrice: Number.isFinite(nextCost as number) ? nextCost : undefined,
        stockStatus: nextStock <= nextThr ? 'low-stock' : 'in-stock',
      });
    }

    await logAdminActivity({
      actorEmail,
      action: 'INVENTORY_UPDATED',
      entityType: 'inventory',
      entityId: product.id,
      summary: `Updated ${product.title}: Stock ${nextStock}, Min Threshold ${nextThr}`,
    });
    setStatusMsg(`Saved stock & threshold for ${product.title}`);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const handleBulkRestock = async () => {
    const delta = Math.floor(Number(bulkDelta));
    if (!Number.isFinite(delta) || selectedIds.length === 0 || !onUpdateProduct) return;
    for (const id of selectedIds) {
      const p = products.find((x) => x.id === id);
      if (!p) continue;
      const nextStock = Math.max(0, (p.stockCount ?? 0) + delta);
      const thr = thresholdOverrides[p.id] ?? p.minStockThreshold ?? defaultLowStockThreshold;
      onUpdateProduct({
        ...p,
        stockCount: nextStock,
        stockStatus: nextStock <= thr ? 'low-stock' : 'in-stock',
      });
    }
    await logAdminActivity({
      actorEmail,
      action: 'BULK_STOCK_ADJUSTED',
      entityType: 'inventory',
      entityId: selectedIds.join(','),
      summary: `Bulk adjusted ${selectedIds.length} product(s) by ${delta >= 0 ? '+' : ''}${delta} units`,
    });
    setStatusMsg(`Updated ${selectedIds.length} product(s) by ${delta >= 0 ? '+' : ''}${delta}`);
    setSelectedIds([]);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const outOfStockCount = alerts.filter((a) => a.severity === 'out-of-stock').length;
  const lowOnlyCount = alerts.filter((a) => a.severity === 'low-stock').length;

  return (
    <div className="p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto">
      {/* Alert KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`p-4 rounded-2xl border ${cardClass}`}>
          <div className={`text-xs font-semibold ${mutedText}`}>Total Alert Items</div>
          <div className="text-2xl font-extrabold mt-1 tabular-nums text-amber-600">
            {alerts.length}
          </div>
        </div>
        <div className={`p-4 rounded-2xl border ${cardClass}`}>
          <div className={`text-xs font-semibold ${mutedText}`}>Out of Stock</div>
          <div className="text-2xl font-extrabold mt-1 tabular-nums text-rose-600">
            {outOfStockCount}
          </div>
        </div>
        <div className={`p-4 rounded-2xl border ${cardClass}`}>
          <div className={`text-xs font-semibold ${mutedText}`}>Low Stock (Above 0)</div>
          <div className="text-2xl font-extrabold mt-1 tabular-nums text-amber-500">
            {lowOnlyCount}
          </div>
        </div>
      </div>

      {statusMsg ? (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4" />
          {statusMsg}
        </div>
      ) : null}

      {/* Filter & Bulk Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, category..."
              className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs w-56 ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-white border-[#cbe5d5] text-[#101f16]'
              }`}
            />
          </div>
          {[
            { id: 'all', label: 'All Stock' },
            { id: 'low', label: `Low / Out (${alerts.length})` },
            { id: 'out', label: `Out of Stock (${outOfStockCount})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStockFilter(f.id as 'all' | 'low' | 'out')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                stockFilter === f.id
                  ? 'bg-[#054223] text-white'
                  : darkMode
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-[#eff8f3] text-[#054223]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold">{selectedIds.length} selected</span>
            <input
              type="number"
              value={bulkDelta}
              onChange={(e) => setBulkDelta(e.target.value)}
              className={`w-20 px-2 py-1 rounded-lg border text-xs font-bold ${
                darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-[#cbe5d5]'
              }`}
            />
            <button
              type="button"
              onClick={handleBulkRestock}
              className="px-3 py-1.5 rounded-lg bg-[#f6c431] hover:bg-[#e0b024] text-[#101f16] text-xs font-extrabold"
            >
              Bulk Adjust
            </button>
          </div>
        ) : null}
      </div>

      {/* Inventory Table */}
      <div className={`p-5 rounded-2xl border overflow-x-auto ${cardClass}`}>
        <div className="flex items-center gap-2 mb-3">
          {mode === 'low-stock' ? (
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          ) : (
            <Boxes className="w-4 h-4 text-[#054223]" />
          )}
          <h3 className="text-sm font-extrabold">
            {mode === 'low-stock' ? 'Products Requiring Restock' : 'Inventory & Cost Management'}
          </h3>
        </div>
        {filteredProducts.length === 0 ? (
          <p className={`text-xs py-10 text-center ${mutedText}`}>
            No products match the current inventory filter.
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr
                className={`border-b ${
                  darkMode ? 'border-slate-800 text-slate-400' : 'border-[#edf4f0] text-[#526558]'
                }`}
              >
                <th className="text-left py-2.5 w-8">
                  <input
                    type="checkbox"
                    checked={
                      filteredProducts.length > 0 &&
                      selectedIds.length === filteredProducts.length
                    }
                    onChange={(e) =>
                      setSelectedIds(
                        e.target.checked ? filteredProducts.map((p) => p.id) : []
                      )
                    }
                  />
                </th>
                <th className="text-left py-2.5 font-bold">Product</th>
                <th className="text-left py-2.5 font-bold">Status</th>
                <th className="text-right py-2.5 font-bold">Stock Qty</th>
                <th className="text-right py-2.5 font-bold">Min Threshold</th>
                <th className="text-right py-2.5 font-bold">Cost Price (PKR)</th>
                <th className="text-right py-2.5 font-bold">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const stock = typeof p.stockCount === 'number' ? p.stockCount : 0;
                const thr =
                  thresholdOverrides[p.id] ?? p.minStockThreshold ?? defaultLowStockThreshold;
                const isOut = stock === 0;
                const isLow = stock > 0 && stock <= thr;
                return (
                  <tr
                    key={p.id}
                    className={`border-b last:border-b-0 ${
                      darkMode ? 'border-slate-800/70' : 'border-[#f1f6f3]'
                    }`}
                  >
                    <td className="py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, p.id]
                              : prev.filter((id) => id !== p.id)
                          )
                        }
                      />
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <ResilientImage
                          src={p.image}
                          alt={p.title}
                          className="w-9 h-9 rounded-lg object-cover shrink-0"
                          fallbackLabel="KM"
                        />
                        <div>
                          <div className="font-bold">{p.title}</div>
                          <div className={`text-[10px] ${mutedText}`}>
                            SKU: {p.sku || p.id.toUpperCase()} · {p.category}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isOut
                            ? 'bg-rose-100 text-rose-700'
                            : isLow
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-[#e3f4ec] text-[#054223]'
                        }`}
                      >
                        {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'Healthy'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={draftStocks[p.id] ?? String(stock)}
                        onChange={(e) =>
                          setDraftStocks((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        className={`w-20 px-2 py-1 rounded-lg border text-xs text-right tabular-nums ${
                          darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-[#cbe5d5]'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={draftThresholds[p.id] ?? String(thr)}
                        onChange={(e) =>
                          setDraftThresholds((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        className={`w-20 px-2 py-1 rounded-lg border text-xs text-right tabular-nums ${
                          darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-[#cbe5d5]'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        placeholder="Optional"
                        value={
                          draftCosts[p.id] ??
                          (typeof p.costPrice === 'number' ? String(p.costPrice) : '')
                        }
                        onChange={(e) =>
                          setDraftCosts((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        className={`w-24 px-2 py-1 rounded-lg border text-xs text-right tabular-nums ${
                          darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-[#cbe5d5]'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSaveRow(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#054223] hover:bg-[#04321a] text-white text-[11px] font-bold"
                      >
                        <Save className="w-3 h-3" />
                        Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
