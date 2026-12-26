import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  computeCustomerAnalytics,
  type EnrichedCustomer,
} from '../services/adminAnalytics';
import { upsertManagedCustomer } from '../services/adminDashboardService';
import type {
  AdminManagedCustomer,
  CustomerAccountStatus,
  OrderReceipt,
} from '../types';

interface AdminCustomersEnhancedProps {
  orders: OrderReceipt[];
  managedCustomers: AdminManagedCustomer[];
  onCustomersChanged: (next: AdminManagedCustomer[]) => void;
  darkMode: boolean;
  actorEmail: string;
}

const PAGE_SIZE = 8;

export const AdminCustomersEnhanced: React.FC<AdminCustomersEnhancedProps> = ({
  orders,
  managedCustomers,
  onCustomersChanged,
  darkMode,
  actorEmail,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CustomerAccountStatus | 'returning'>('all');
  const [page, setPage] = useState(1);
  const [viewingCustomer, setViewingCustomer] = useState<EnrichedCustomer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<{
    id?: string;
    fullName: string;
    email: string;
    phone: string;
    city: string;
    address: string;
    accountStatus: CustomerAccountStatus;
    adminNotes: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const analytics = useMemo(
    () => computeCustomerAnalytics(orders, managedCustomers, '30d'),
    [orders, managedCustomers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return analytics.customers.filter((c) => {
      if (statusFilter === 'returning' && c.ordersCount <= 1) return false;
      if (
        (statusFilter === 'active' ||
          statusFilter === 'suspended' ||
          statusFilter === 'blocked') &&
        c.accountStatus !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
      );
    });
  }, [analytics.customers, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const cardClass = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#dcece3] text-[#101f16]';
  const mutedText = darkMode ? 'text-slate-400' : 'text-[#526558]';

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !editingCustomer.fullName.trim() || !editingCustomer.email.trim()) {
      return;
    }
    const next = await upsertManagedCustomer(editingCustomer, actorEmail);
    onCustomersChanged(next);
    setEditingCustomer(null);
    setFeedback(`Customer "${editingCustomer.fullName}" saved.`);
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div className="p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Customers', value: analytics.totalCustomers },
          { label: 'New (30 Days)', value: analytics.newCustomers },
          { label: 'Active Buyers', value: analytics.activeCustomers },
          { label: 'Returning (2+ Orders)', value: analytics.returningCustomers },
        ].map((k) => (
          <div key={k.label} className={`p-4 rounded-2xl border ${cardClass}`}>
            <div className={`text-xs font-semibold ${mutedText}`}>{k.label}</div>
            <div className="text-2xl font-extrabold tabular-nums mt-1">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Security Notice */}
      <div
        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs ${
          darkMode
            ? 'bg-slate-900 border-slate-700 text-slate-300'
            : 'bg-[#f1faf5] border-[#cde5d7] text-[#054223]'
        }`}
      >
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>
          Customer passwords and payment credentials are never accessible or displayed in the Admin Dashboard.
        </span>
      </div>

      {feedback ? (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4" />
          {feedback}
        </div>
      ) : null}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, phone, city..."
              className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs w-60 ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-white border-[#cbe5d5] text-[#101f16]'
              }`}
            />
          </div>
          {(['all', 'active', 'returning', 'suspended', 'blocked'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatusFilter(s);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                statusFilter === s
                  ? 'bg-[#054223] text-white'
                  : darkMode
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-[#eff8f3] text-[#054223]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            setEditingCustomer({
              fullName: '',
              email: '',
              phone: '',
              city: 'Lahore',
              address: '',
              accountStatus: 'active',
              adminNotes: '',
            })
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#054223] hover:bg-[#04321a] text-white text-xs font-bold"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Customer
        </button>
      </div>

      {/* Table */}
      <div className={`p-5 rounded-2xl border overflow-x-auto ${cardClass}`}>
        {pageItems.length === 0 ? (
          <p className={`text-xs py-10 text-center ${mutedText}`}>No customers found.</p>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr
                className={`border-b ${
                  darkMode ? 'border-slate-800 text-slate-400' : 'border-[#edf4f0] text-[#526558]'
                }`}
              >
                <th className="text-left py-2.5 font-bold">Customer</th>
                <th className="text-left py-2.5 font-bold">City</th>
                <th className="text-left py-2.5 font-bold">Status</th>
                <th className="text-right py-2.5 font-bold">Orders</th>
                <th className="text-right py-2.5 font-bold">Lifetime Spend</th>
                <th className="text-right py-2.5 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((c) => (
                <tr
                  key={c.id}
                  className={`border-b last:border-b-0 ${
                    darkMode ? 'border-slate-800/70' : 'border-[#f1f6f3]'
                  }`}
                >
                  <td className="py-3">
                    <div className="font-bold">{c.name}</div>
                    <div className={`text-[10px] ${mutedText}`}>
                      {c.email || 'No email'} · {c.phone}
                    </div>
                  </td>
                  <td className="py-3">{c.city}</td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold capitalize ${
                        c.accountStatus === 'active'
                          ? 'bg-[#e3f4ec] text-[#054223]'
                          : c.accountStatus === 'suspended'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {c.accountStatus}
                    </span>
                  </td>
                  <td className="py-3 text-right font-bold tabular-nums">{c.ordersCount}</td>
                  <td className="py-3 text-right font-extrabold tabular-nums">
                    Rs. {c.lifetimeSpending.toLocaleString()}
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingCustomer(c)}
                        className="p-1.5 rounded-lg bg-[#eff8f3] text-[#054223] hover:bg-[#dff0e6]"
                        title="View Profile & Orders"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingCustomer({
                            id: c.id,
                            fullName: c.name,
                            email: c.email,
                            phone: c.phone,
                            city: c.city,
                            address: c.address,
                            accountStatus: c.accountStatus,
                            adminNotes: c.adminNotes,
                          })
                        }
                        className="p-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100"
                        title="Edit Customer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between pt-4 mt-2 border-t border-[#edf4f0] text-xs">
            <span className={mutedText}>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-2.5 py-1 rounded-lg border disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1 rounded-lg border disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Add / Edit Customer Modal */}
      {editingCustomer ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCustomer}
            className={`w-full max-w-md rounded-2xl border p-6 shadow-xl flex flex-col gap-3 ${cardClass}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                {editingCustomer.id ? 'Edit Customer' : 'Add New Customer'}
              </h3>
              <button type="button" onClick={() => setEditingCustomer(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Full Name"
              value={editingCustomer.fullName}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, fullName: e.target.value })}
              className="px-3 py-2 rounded-lg border text-xs bg-transparent"
            />
            <input
              required
              type="email"
              placeholder="Email Address"
              value={editingCustomer.email}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
              className="px-3 py-2 rounded-lg border text-xs bg-transparent"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Phone"
                value={editingCustomer.phone}
                onChange={(e) => setEditingCustomer({ ...editingCustomer, phone: e.target.value })}
                className="px-3 py-2 rounded-lg border text-xs bg-transparent"
              />
              <input
                placeholder="City"
                value={editingCustomer.city}
                onChange={(e) => setEditingCustomer({ ...editingCustomer, city: e.target.value })}
                className="px-3 py-2 rounded-lg border text-xs bg-transparent"
              />
            </div>
            <input
              placeholder="Address"
              value={editingCustomer.address}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, address: e.target.value })}
              className="px-3 py-2 rounded-lg border text-xs bg-transparent"
            />
            <select
              value={editingCustomer.accountStatus}
              onChange={(e) =>
                setEditingCustomer({
                  ...editingCustomer,
                  accountStatus: e.target.value as CustomerAccountStatus,
                })
              }
              className="px-3 py-2 rounded-lg border text-xs bg-transparent font-bold"
            >
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="blocked">Blocked</option>
            </select>
            <textarea
              rows={2}
              placeholder="Internal Admin Notes (never visible to customer)"
              value={editingCustomer.adminNotes}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, adminNotes: e.target.value })}
              className="px-3 py-2 rounded-lg border text-xs bg-transparent"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="px-3 py-1.5 rounded-lg border text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#054223] text-white text-xs font-bold"
              >
                Save Customer
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* View Customer Profile Modal */}
      {viewingCustomer ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div
            className={`w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl border p-6 shadow-xl flex flex-col gap-4 ${cardClass}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-extrabold">{viewingCustomer.name}</h3>
                <p className={`text-xs ${mutedText}`}>
                  {viewingCustomer.email || 'No email'} · {viewingCustomer.phone}
                </p>
              </div>
              <button type="button" onClick={() => setViewingCustomer(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className={`p-3 rounded-xl border ${darkMode ? 'border-slate-700' : 'border-[#e0efe6]'}`}>
                <div className={`text-[10px] ${mutedText}`}>Orders</div>
                <div className="text-base font-extrabold">{viewingCustomer.ordersCount}</div>
              </div>
              <div className={`p-3 rounded-xl border ${darkMode ? 'border-slate-700' : 'border-[#e0efe6]'}`}>
                <div className={`text-[10px] ${mutedText}`}>Lifetime Spend</div>
                <div className="text-base font-extrabold">
                  Rs. {viewingCustomer.lifetimeSpending.toLocaleString()}
                </div>
              </div>
              <div className={`p-3 rounded-xl border ${darkMode ? 'border-slate-700' : 'border-[#e0efe6]'}`}>
                <div className={`text-[10px] ${mutedText}`}>Status</div>
                <div className="text-sm font-extrabold capitalize">
                  {viewingCustomer.accountStatus}
                </div>
              </div>
            </div>

            <div className="text-xs">
              <div className="font-bold mb-1">Address</div>
              <p className={mutedText}>
                {viewingCustomer.address || 'Not provided'}, {viewingCustomer.city}
              </p>
            </div>

            <div>
              <div className="text-xs font-bold mb-2">
                Order History ({viewingCustomer.orders.length})
              </div>
              {viewingCustomer.orders.length === 0 ? (
                <p className={`text-xs ${mutedText}`}>No orders placed yet.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {viewingCustomer.orders.map((o) => (
                    <div
                      key={o.orderId}
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        darkMode ? 'border-slate-700 bg-slate-800/40' : 'border-[#e3efe8] bg-[#f8fcfa]'
                      }`}
                    >
                      <div>
                        <div className="font-bold">{o.orderId}</div>
                        <div className={`text-[10px] ${mutedText}`}>
                          {o.items.length} item(s) · {o.status || 'Pending'}
                        </div>
                      </div>
                      <div className="font-extrabold tabular-nums">
                        Rs. {Number(o.total || 0).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
