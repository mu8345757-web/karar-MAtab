import React, { useState } from 'react';
import { CheckCircle2, Store, X } from 'lucide-react';
import type { VendorRecord } from '../services/advanced2026Math';
import {
  loadVendorPayouts,
  loadVendors,
  saveVendorPayouts,
  saveVendors,
} from '../services/advanced2026Service';

interface VendorPortalModalProps {
  open: boolean;
  onClose: () => void;
  defaultEmail?: string;
  defaultName?: string;
}

export const VendorPortalModal: React.FC<VendorPortalModalProps> = ({
  open,
  onClose,
  defaultEmail = '',
  defaultName = '',
}) => {
  const [vendors, setVendors] = useState<VendorRecord[]>(() => loadVendors());
  const [payouts, setPayouts] = useState(() => loadVendorPayouts());
  const [activeVendorId, setActiveVendorId] = useState<string>(() => loadVendors()[0]?.id ?? '');
  const [form, setForm] = useState({
    storeName: '',
    ownerName: defaultName,
    email: defaultEmail,
    phone: '',
    description: '',
  });
  const [payoutAmount, setPayoutAmount] = useState('1000');
  const [payoutRef, setPayoutRef] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const activeVendor = vendors.find((v) => v.id === activeVendorId) ?? null;

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.storeName.trim() || !form.email.trim()) return;
    const record: VendorRecord = {
      id: `vnd-${Date.now()}`,
      storeName: form.storeName.trim(),
      ownerName: form.ownerName.trim() || 'Vendor Owner',
      email: form.email.trim(),
      phone: form.phone.trim(),
      description: form.description.trim(),
      commissionRatePercent: 12,
      status: 'pending',
      balancePkr: 0,
      createdAt: new Date().toISOString(),
    };
    const next = [record, ...vendors];
    saveVendors(next);
    setVendors(next);
    setActiveVendorId(record.id);
    setForm({ storeName: '', ownerName: '', email: '', phone: '', description: '' });
    setNotice('Vendor application submitted! Awaiting Admin approval.');
  };

  const handleRequestPayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVendor) return;
    const amt = Math.max(100, Number(payoutAmount || 0));
    const req = {
      id: `pay-${Date.now()}`,
      vendorId: activeVendor.id,
      storeName: activeVendor.storeName,
      amountPkr: amt,
      payoutMethod: 'Bank Transfer',
      accountReference: payoutRef.trim() || 'On file',
      status: 'requested' as const,
      requestedAt: new Date().toISOString(),
    };
    const next = [req, ...payouts];
    saveVendorPayouts(next);
    setPayouts(next);
    setPayoutRef('');
    setNotice(`Withdrawal request of Rs. ${amt.toLocaleString()} submitted.`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-[#cbe5d5]">
        <div className="px-6 py-4 bg-[#054223] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-[#f6c431]" />
            <h2 className="text-base font-extrabold">Multi-Vendor Seller Portal</h2>
          </div>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {notice ? (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {notice}
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Registration Form */}
            <form onSubmit={handleRegister} className="rounded-2xl border border-[#dcece3] p-4 flex flex-col gap-3 text-xs">
              <h3 className="text-sm font-extrabold text-[#101f16]">Register a New Vendor Store</h3>
              <input
                required
                placeholder="Store Name"
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#cbe5d5]"
              />
              <input
                required
                placeholder="Owner Full Name"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#cbe5d5]"
              />
              <input
                required
                type="email"
                placeholder="Vendor Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#cbe5d5]"
              />
              <input
                placeholder="Phone Number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#cbe5d5]"
              />
              <textarea
                rows={2}
                placeholder="Store Description & Herbal Specialties"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#cbe5d5]"
              />
              <button type="submit" className="py-2 rounded-xl bg-[#054223] text-white font-extrabold">
                Submit Vendor Application
              </button>
            </form>

            {/* Active Vendor Dashboard */}
            <div className="rounded-2xl border border-[#dcece3] p-4 flex flex-col gap-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#101f16]">Vendor Dashboard</h3>
                {vendors.length > 0 ? (
                  <select
                    value={activeVendorId}
                    onChange={(e) => setActiveVendorId(e.target.value)}
                    className="px-2 py-1 rounded-lg border border-[#cbe5d5] font-bold"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>{v.storeName}</option>
                    ))}
                  </select>
                ) : null}
              </div>

              {!activeVendor ? (
                <p className="text-[#526558] py-8 text-center">
                  No vendor stores registered yet. Submit the form to apply for a marketplace storefront.
                </p>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-[#f4faf6] border border-[#dcece3]">
                    <div className="font-extrabold text-sm">{activeVendor.storeName}</div>
                    <div className="text-[11px] text-[#526558]">{activeVendor.email}</div>
                    <div className="mt-2 flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold capitalize ${
                          activeVendor.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : activeVendor.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {activeVendor.status}
                      </span>
                      <span className="text-[11px] font-bold">
                        Commission: {activeVendor.commissionRatePercent}%
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl border border-[#dcece3] flex justify-between items-center">
                    <span className="text-[#526558] font-semibold">Available Earnings</span>
                    <span className="text-base font-extrabold text-[#054223]">
                      Rs. {activeVendor.balancePkr.toLocaleString()}
                    </span>
                  </div>

                  <form onSubmit={handleRequestPayout} className="flex flex-col gap-2">
                    <div className="font-bold">Request Withdrawal</div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={100}
                        value={payoutAmount}
                        onChange={(e) => setPayoutAmount(e.target.value)}
                        className="w-28 px-2.5 py-1.5 rounded-lg border border-[#cbe5d5]"
                      />
                      <input
                        placeholder="IBAN / Account Reference"
                        value={payoutRef}
                        onChange={(e) => setPayoutRef(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#cbe5d5]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="py-1.5 rounded-lg bg-[#f6c431] text-[#101f16] font-extrabold"
                    >
                      Request Payout
                    </button>
                  </form>

                  <div className="text-[11px] text-[#526558]">
                    Payout Requests: {payouts.filter((p) => p.vendorId === activeVendor.id).length}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
