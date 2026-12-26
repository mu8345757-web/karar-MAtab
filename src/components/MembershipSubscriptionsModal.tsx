import React, { useState } from 'react';
import { CheckCircle2, Crown, RefreshCw, X } from 'lucide-react';
import {
  formatCurrencyAmount,
  type CurrencyRateConfig,
  type SupportedCurrency,
} from '../services/advanced2026Math';
import {
  createCustomerSubscription,
  loadCustomerMembership,
  loadCustomerSubscriptions,
  loadMembershipPlans,
  loadSubscriptionPlans,
  saveCustomerMembership,
  updateCustomerSubscriptionStatus,
} from '../services/advanced2026Service';
import {
  INTEGRATION_UNAVAILABLE_MESSAGE,
  useOptionalIntegrations,
} from '../services/integrationsConfig';

interface MembershipSubscriptionsModalProps {
  open: boolean;
  onClose: () => void;
  customerEmail: string;
  currency: SupportedCurrency;
  rates: CurrencyRateConfig[];
}

export const MembershipSubscriptionsModal: React.FC<MembershipSubscriptionsModalProps> = ({
  open,
  onClose,
  customerEmail,
  currency,
  rates,
}) => {
  const [tab, setTab] = useState<'memberships' | 'subscriptions'>('memberships');
  const [memPlans] = useState(() => loadMembershipPlans());
  const [subPlans] = useState(() => loadSubscriptionPlans());
  const [activeMem, setActiveMem] = useState(() => loadCustomerMembership(customerEmail));
  const [mySubs, setMySubs] = useState(() => loadCustomerSubscriptions());
  const { status: integrations } = useOptionalIntegrations();
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-4xl max-h-[88vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-[#cbe5d5]">
        <div className="px-6 py-4 bg-[#054223] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#f6c431]" />
            <h2 className="text-base font-extrabold">Memberships &amp; Subscriptions</h2>
          </div>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4 flex gap-2 border-b border-[#e6f0ea]">
          {[
            { id: 'memberships', label: 'Membership Tiers (Free / Basic / Premium / VIP)' },
            { id: 'subscriptions', label: 'Recurring Subscriptions' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2.5 text-xs font-extrabold border-b-2 transition-colors ${
                tab === t.id
                  ? 'border-[#054223] text-[#054223]'
                  : 'border-transparent text-[#526558]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6 flex flex-col gap-5">
          {notice ? (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {notice}
            </div>
          ) : null}

          {tab === 'memberships' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {memPlans.filter((p) => p.active).map((plan) => {
                const isCurrent = activeMem?.tier === plan.tier;
                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl border p-4 flex flex-col gap-3 ${
                      isCurrent
                        ? 'border-[#054223] bg-[#eff8f3] ring-1 ring-[#054223]'
                        : 'border-[#dcece3] bg-white'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-extrabold text-[#101f16]">{plan.tier}</div>
                      <div className="text-xl font-extrabold text-[#054223] mt-1">
                        {plan.priceMonthlyPkr === 0
                          ? 'Free'
                          : `${formatCurrencyAmount(plan.priceMonthlyPkr, currency, rates)}/mo`}
                      </div>
                    </div>
                    <ul className="text-xs text-[#354c3e] flex flex-col gap-1.5 flex-1">
                      {plan.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => {
                        const saved = saveCustomerMembership(plan, customerEmail);
                        setActiveMem(saved);
                        setNotice(`Activated ${plan.tier} Membership! Expires ${new Date(saved.expiresAt).toLocaleDateString()}.`);
                      }}
                      className="w-full py-2 rounded-xl bg-[#054223] text-white text-xs font-extrabold disabled:bg-[#c8ded2] disabled:text-[#354c3e]"
                    >
                      {isCurrent ? 'Current Plan' : `Select ${plan.tier}`}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {subPlans.filter((p) => p.active).map((plan) => (
                  <div key={plan.id} className="rounded-2xl border border-[#dcece3] p-4 flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#054223] capitalize">
                      <RefreshCw className="w-3.5 h-3.5" />
                      {plan.interval} Plan
                    </div>
                    <div className="text-sm font-extrabold text-[#101f16]">{plan.name}</div>
                    <div className="text-lg font-extrabold text-[#054223]">
                      {formatCurrencyAmount(plan.pricePkr, currency, rates)}
                    </div>
                    <div className="text-[11px] text-emerald-700 font-bold">
                      Save {plan.discountPercent}% vs one-time order
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = createCustomerSubscription(plan, customerEmail);
                        setMySubs(next);
                        setNotice(
                          integrations.stripe || integrations.paypal
                            ? `Subscribed to ${plan.name}!`
                            : `Saved ${plan.name} preference. Automated payment billing: ${INTEGRATION_UNAVAILABLE_MESSAGE}`
                        );
                      }}
                      className="mt-2 py-2 rounded-xl bg-[#f6c431] hover:bg-[#e0b024] text-[#101f16] text-xs font-extrabold"
                    >
                      Subscribe Now
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#526558] mb-2">
                  Your Active &amp; Past Subscriptions ({mySubs.length})
                </h3>
                {mySubs.length === 0 ? (
                  <p className="text-xs text-[#526558]">No subscriptions started yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {mySubs.map((s) => (
                      <div
                        key={s.id}
                        className="p-3 rounded-xl border border-[#dcece3] flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-extrabold">{s.planName}</div>
                          <div className="text-[11px] text-[#526558]">
                            {s.interval} · Next billing: {new Date(s.nextBillingAt).toLocaleDateString()} · Status: <strong className="capitalize">{s.status}</strong>
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          {s.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => setMySubs(updateCustomerSubscriptionStatus(s.id, 'paused'))}
                              className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-bold"
                            >
                              Pause
                            </button>
                          ) : s.status === 'paused' ? (
                            <button
                              type="button"
                              onClick={() => setMySubs(updateCustomerSubscriptionStatus(s.id, 'active'))}
                              className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold"
                            >
                              Resume
                            </button>
                          ) : null}
                          {s.status !== 'cancelled' ? (
                            <button
                              type="button"
                              onClick={() => setMySubs(updateCustomerSubscriptionStatus(s.id, 'cancelled'))}
                              className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 font-bold"
                            >
                              Cancel
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
