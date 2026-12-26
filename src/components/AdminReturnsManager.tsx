import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  RETURN_STATUSES,
  adminUpdateReturnRequest,
  loadReturnPolicy,
  loadReturnRequests,
  saveReturnPolicy,
} from '../services/accountService';
import type { ReturnPolicyConfig, ReturnRequest, ReturnStatus } from '../types';

export const AdminReturnsManager: React.FC = () => {
  const [requests, setRequests] = useState<ReturnRequest[]>(() =>
    loadReturnRequests()
  );
  const [policy, setPolicy] = useState<ReturnPolicyConfig>(() =>
    loadReturnPolicy()
  );
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState<ReturnStatus>('Approved');
  const [adminNotes, setAdminNotes] = useState('');
  const [adminResponse, setAdminResponse] = useState('');
  const [refundConfirmed, setRefundConfirmed] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    const sync = () => setRequests(loadReturnRequests());
    window.addEventListener('karar:returns-updated', sync);
    return () => window.removeEventListener('karar:returns-updated', sync);
  }, []);

  const filtered = useMemo(
    () =>
      statusFilter === 'All'
        ? requests
        : requests.filter((r) => r.status === statusFilter),
    [requests, statusFilter]
  );

  const selected = useMemo(
    () => requests.find((r) => r.id === selectedId) ?? null,
    [requests, selectedId]
  );

  const openEditor = (req: ReturnRequest) => {
    setSelectedId(req.id);
    setNextStatus(req.status);
    setAdminNotes(req.adminNotes ?? '');
    setAdminResponse(req.adminResponse ?? '');
    setRefundConfirmed(req.refundConfirmed);
    setFeedback(null);
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setFeedback(null);
    const res = await adminUpdateReturnRequest({
      id: selected.id,
      nextStatus,
      adminNotes,
      adminResponse,
      refundConfirmed,
      isAdmin: true,
    });
    if (res.error || !res.data) {
      setFeedback({ type: 'err', text: res.error || 'Update denied.' });
      return;
    }
    setRequests(loadReturnRequests());
    setFeedback({
      type: 'ok',
      text: `Updated ${res.data.requestNumber} to ${res.data.status}.`,
    });
  };

  return (
    <div className="p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
      {/* Return Policy Settings Bar */}
      <div className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <h3 className="text-sm font-extrabold text-[#101f16] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#054223]" />
              <span>Store Return Policy</span>
            </h3>
            <p className="text-[11px] text-[#707971]">
              Governs customer return eligibility across the storefront.
            </p>
          </div>
          <label className="text-[11px] font-bold text-[#404942] flex flex-col gap-1">
            Return Window (days)
            <input
              type="number"
              min={0}
              max={365}
              value={policy.returnWindowDays}
              onChange={(e) =>
                setPolicy({
                  ...policy,
                  returnWindowDays: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-24 px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] text-xs"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#404942] pb-1.5">
            <input
              type="checkbox"
              checked={policy.enabled}
              onChange={(e) => setPolicy({ ...policy, enabled: e.target.checked })}
            />
            <span>Returns Enabled</span>
          </label>
        </div>
        <button
          type="button"
          onClick={() => {
            saveReturnPolicy(policy);
            setFeedback({ type: 'ok', text: 'Return policy settings saved.' });
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#054223] text-white text-xs font-extrabold"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save Policy</span>
        </button>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-bold flex items-center gap-2 ${
            feedback.type === 'err'
              ? 'bg-[#fff2f2] border border-[#f5c2c2] text-[#ba1a1a]'
              : 'bg-[#f1faf4] border border-[#96d5a9] text-[#054223]'
          }`}
        >
          {feedback.type === 'err' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Table */}
        <div className="xl:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#101f16]">
              Customer Return Requests ({filtered.length})
            </h3>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs font-bold"
            >
              <option value="All">All Statuses</option>
              {RETURN_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl border border-[#dce6de] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f4faf6] text-[#404942] border-b border-[#dce6de]">
                <tr>
                  <th className="py-2.5 px-3 font-extrabold">Request / Order</th>
                  <th className="py-2.5 px-3 font-extrabold">Customer</th>
                  <th className="py-2.5 px-3 font-extrabold">Amount</th>
                  <th className="py-2.5 px-3 font-extrabold">Status</th>
                  <th className="py-2.5 px-3 font-extrabold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf4f0]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#707971]">
                      No return requests submitted yet.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr
                      key={r.id}
                      className={selectedId === r.id ? 'bg-[#edf8f1]' : ''}
                    >
                      <td className="py-2.5 px-3">
                        <p className="font-extrabold text-[#054223]">
                          {r.requestNumber}
                        </p>
                        <p className="text-[10px] text-[#55665c]">#{r.orderId}</p>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-bold text-[#101f16]">{r.customerName}</p>
                        <p className="text-[10px] text-[#55665c]">{r.customerEmail}</p>
                      </td>
                      <td className="py-2.5 px-3 font-extrabold tabular-nums">
                        Rs. {r.requestedRefundAmount.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#e3f4ec] text-[#054223]">
                          {r.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditor(r)}
                          className="px-3 py-1 rounded-lg bg-[#054223] text-white text-[10px] font-extrabold"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Review Editor */}
        <div className="xl:col-span-5 rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-3">
          {selected ? (
            <form onSubmit={handleSaveUpdate} className="flex flex-col gap-3 text-xs">
              <div className="border-b border-[#e5ece7] pb-2">
                <h4 className="text-sm font-extrabold text-[#101f16]">
                  Review {selected.requestNumber} (Order #{selected.orderId})
                </h4>
                <p className="text-[11px] text-[#55665c]">
                  {selected.customerName} · {selected.customerPhone} · {selected.reason}
                </p>
              </div>
              <p className="text-[#404942] bg-[#f8faf8] p-2.5 rounded-lg border border-[#e5ece7]">
                {selected.description}
              </p>
              {selected.supportingImages.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selected.supportingImages.map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt="Evidence"
                      className="w-16 h-16 rounded-lg object-cover border border-[#dce6de]"
                    />
                  ))}
                </div>
              ) : null}

              <label className="flex flex-col gap-1 font-bold text-[#101f16]">
                Update Status
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as ReturnStatus)}
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                >
                  {RETURN_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              {nextStatus === 'Refunded' ? (
                <label className="flex items-start gap-2 rounded-lg bg-[#fffbeb] border border-[#fde68a] p-2.5 text-[11px] font-bold text-[#92400e] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={refundConfirmed}
                    onChange={(e) => setRefundConfirmed(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I explicitly confirm that Rs.{' '}
                    {selected.requestedRefundAmount.toLocaleString()} refund payment has been processed and verified.
                  </span>
                </label>
              ) : null}

              <label className="flex flex-col gap-1 font-bold text-[#101f16]">
                Customer-Visible Response
                <textarea
                  rows={2}
                  value={adminResponse}
                  onChange={(e) => setAdminResponse(e.target.value)}
                  placeholder="Share approval instructions or refund reference..."
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs font-normal"
                />
              </label>

              <label className="flex flex-col gap-1 font-bold text-[#101f16]">
                Internal Admin Notes
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Internal verification note..."
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs font-normal"
                />
              </label>

              <button
                type="submit"
                className="py-2.5 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white font-extrabold"
              >
                Save Return Update
              </button>

              <div className="border-t border-[#e5ece7] pt-2 flex flex-col gap-1">
                <span className="text-[10px] font-extrabold text-[#707971] uppercase">
                  Return History ({selected.history.length})
                </span>
                {selected.history.map((h) => (
                  <p key={h.id} className="text-[11px] text-[#55665c]">
                    <strong className="text-[#101f16]">{h.status}</strong> — {h.note} ({h.changedBy})
                  </p>
                ))}
              </div>
            </form>
          ) : (
            <div className="py-12 text-center text-xs text-[#707971] flex flex-col items-center gap-2">
              <RotateCcw className="w-6 h-6 text-[#054223] opacity-60" />
              <span>Select a return request to review, approve, reject, or process refunds.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
