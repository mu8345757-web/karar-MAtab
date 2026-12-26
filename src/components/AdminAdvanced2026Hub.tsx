import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Crown,
  Globe,
  MessageSquare,
  Palette,
  RefreshCw,
  Send,
  Sparkles,
  Store,
  Warehouse,
} from 'lucide-react';
import type { AdvancedFeatureKey, CurrencyRateConfig, PersonalizationField } from '../services/advanced2026Math';
import {
  appendWhatsAppLog,
  loadChatConversations,
  loadChatMessages,
  loadCurrencyRates,
  loadFeatureToggles,
  loadInventoryMovements,
  loadMembershipPlans,
  loadPersonalizationFields,
  loadProductTranslations,
  loadSubscriptionPlans,
  loadVendorPayouts,
  loadVendors,
  loadWhatsAppLogs,
  saveCurrencyRates,
  savePersonalizationFields,
  saveProductTranslation,
  saveVendorPayouts,
  saveVendors,
  sendChatMessage,
  setFeatureToggle,
  subscribeRealtimeEvents,
  updateChatConversationStatus,
} from '../services/advanced2026Service';
import type { Product } from '../types';
import {
  INTEGRATION_UNAVAILABLE_MESSAGE,
  useOptionalIntegrations,
} from '../services/integrationsConfig';

interface AdminAdvanced2026HubProps {
  products: Product[];
  darkMode: boolean;
  actorEmail: string;
}

type SubTab =
  | 'toggles'
  | 'chat'
  | 'whatsapp'
  | 'vendors'
  | 'currency'
  | 'languages'
  | 'inventory'
  | 'personalization'
  | 'plans';

export const AdminAdvanced2026Hub: React.FC<AdminAdvanced2026HubProps> = ({
  products,
  darkMode,
  actorEmail,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('toggles');
  const [toggles, setToggles] = useState(() => loadFeatureToggles());
  const [convs, setConvs] = useState(() => loadChatConversations());
  const [selectedConvId, setSelectedConvId] = useState<string>(() => loadChatConversations()[0]?.id ?? '');
  const [chatReply, setChatReply] = useState('');
  const [waLogs, setWaLogs] = useState(() => loadWhatsAppLogs());
  const [waTestPhone, setWaTestPhone] = useState('03001234567');
  const [vendors, setVendors] = useState(() => loadVendors());
  const [payouts, setPayouts] = useState(() => loadVendorPayouts());
  const [rates, setRates] = useState<CurrencyRateConfig[]>(() => loadCurrencyRates());
  const [translations, setTranslations] = useState(() => loadProductTranslations());
  const [trForm, setTrForm] = useState({ productId: products[0]?.id ?? '', lang: 'ur' as 'ur' | 'ar', title: '', desc: '' });
  const [persFields, setPersFields] = useState<PersonalizationField[]>(() => loadPersonalizationFields());
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldCharge, setNewFieldCharge] = useState('150');
  const [movements] = useState(() => loadInventoryMovements());
  const [subPlans] = useState(() => loadSubscriptionPlans());
  const [memPlans] = useState(() => loadMembershipPlans());
  const { status: integrations } = useOptionalIntegrations();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeRealtimeEvents((ev) => {
      if (ev.type === 'chat_message' || ev.type === 'chat_updated') {
        setConvs(loadChatConversations());
      }
    });
    return unsub;
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const cardClass = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#dcece3] text-[#101f16]';
  const mutedText = darkMode ? 'text-slate-400' : 'text-[#526558]';

  const activeMessages = selectedConvId ? loadChatMessages(selectedConvId) : [];

  const handleToggle = (key: AdvancedFeatureKey, enabled: boolean) => {
    if (key === 'whatsapp_notifications' && enabled && !integrations.whatsapp) {
      flash(INTEGRATION_UNAVAILABLE_MESSAGE);
      return;
    }
    setToggles(setFeatureToggle(key, enabled));
    flash(`Feature "${key}" ${enabled ? 'enabled' : 'disabled'}.`);
  };

  const handleSendWhatsAppTest = async () => {
    if (!integrations.whatsapp) {
      flash(INTEGRATION_UNAVAILABLE_MESSAGE);
      return;
    }
    const res = await fetch('/api/whatsapp/send-notification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: waTestPhone,
        consent: true,
        eventType: 'order_confirmed',
        orderId: 'KM-TEST',
        customerName: 'Test Customer',
        totalPkr: 1999,
      }),
    });
    const data = await res.json();
    const next = appendWhatsAppLog({
      id: `wa-${Date.now()}`,
      orderId: 'KM-TEST',
      phone: data.phone || waTestPhone,
      eventType: 'order_confirmed',
      templateName: data.templateName || 'km_order_confirmed',
      status: data.status || 'failed',
      retryCount: 0,
      messagePreview: data.messagePreview || '',
      error: data.error,
      createdAt: new Date().toISOString(),
    });
    setWaLogs(next);
    flash(`WhatsApp dispatch status: ${data.status}`);
  };

  const handleAdminChatReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConvId || !chatReply.trim()) return;
    const conv = convs.find((c) => c.id === selectedConvId);
    sendChatMessage({
      conversationId: selectedConvId,
      customerName: conv?.customerName || 'Customer',
      senderRole: 'admin',
      senderName: 'Karar Matab Support',
      body: chatReply.trim(),
    });
    updateChatConversationStatus(selectedConvId, { unreadAdminCount: 0, assignedAdminEmail: actorEmail });
    setChatReply('');
    setConvs(loadChatConversations());
  };

  return (
    <div className="p-5 sm:p-7 flex flex-col gap-5 overflow-y-auto">
      {notice ? (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {notice}
        </div>
      ) : null}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'toggles', label: 'All 14 Toggles', icon: Sparkles },
            { id: 'chat', label: 'Live Chat Desk', icon: MessageSquare },
            { id: 'whatsapp', label: 'WhatsApp Logs', icon: Send },
            { id: 'vendors', label: 'Vendors & Payouts', icon: Store },
            { id: 'currency', label: 'Currencies', icon: Coins },
            { id: 'languages', label: 'Translations', icon: Globe },
            { id: 'inventory', label: 'Inventory Ledger', icon: Warehouse },
            { id: 'personalization', label: 'Personalization', icon: Palette },
            { id: 'plans', label: 'Subs & Memberships', icon: Crown },
          ] as Array<{ id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${
                subTab === t.id
                  ? 'bg-[#054223] text-white'
                  : darkMode
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-[#eff8f3] text-[#054223]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. All 14 Feature Toggles */}
      {subTab === 'toggles' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {toggles.map((t) => {
            const unavailable =
              t.key === 'whatsapp_notifications' && !integrations.whatsapp;
            const effectiveEnabled = unavailable ? false : t.enabled;
            return (
              <div key={t.key} className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${cardClass}`}>
                <div>
                  <div className="text-xs font-extrabold">{t.label}</div>
                  <p className={`text-[11px] mt-1 ${mutedText}`}>{t.description}</p>
                  {unavailable ? (
                    <p className="text-[11px] mt-1.5 font-bold text-amber-700">
                      {INTEGRATION_UNAVAILABLE_MESSAGE}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={unavailable}
                  onClick={() => handleToggle(t.key, !t.enabled)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                    unavailable
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : effectiveEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-300 text-slate-700'
                  }`}
                >
                  {effectiveEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* 2. Live Chat Admin Desk */}
      {subTab === 'chat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className={`p-4 rounded-2xl border flex flex-col gap-2 ${cardClass}`}>
            <div className="text-xs font-extrabold mb-1">Conversations ({convs.length})</div>
            {convs.length === 0 ? (
              <p className={`text-xs ${mutedText}`}>No live chats yet. Open the Live Support widget on the storefront to test.</p>
            ) : (
              convs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedConvId(c.id);
                    updateChatConversationStatus(c.id, { unreadAdminCount: 0 });
                    setConvs(loadChatConversations());
                  }}
                  className={`p-2.5 rounded-xl border text-left text-xs ${
                    selectedConvId === c.id ? 'border-[#054223] bg-[#eff8f3] text-[#101f16]' : 'border-transparent'
                  }`}
                >
                  <div className="flex justify-between font-bold">
                    <span>{c.customerName}</span>
                    {c.unreadAdminCount > 0 ? (
                      <span className="px-1.5 rounded-full bg-rose-500 text-white text-[10px]">{c.unreadAdminCount}</span>
                    ) : null}
                  </div>
                  <div className="text-[10px] opacity-70 capitalize">Status: {c.status}</div>
                </button>
              ))
            )}
          </div>
          <div className={`lg:col-span-2 p-4 rounded-2xl border flex flex-col gap-3 min-h-[300px] ${cardClass}`}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold">Chat Thread</span>
              {selectedConvId ? (
                <select
                  onChange={(e) => {
                    setConvs(updateChatConversationStatus(selectedConvId, { status: e.target.value as 'open' | 'pending' | 'resolved' | 'closed' }));
                    flash('Chat status updated.');
                  }}
                  className="px-2 py-1 rounded-lg border text-xs bg-transparent font-bold"
                >
                  <option value="open">Open</option>
                  <option value="pending">Pending</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              ) : null}
            </div>
            <div className="flex-1 overflow-y-auto flex flex-col gap-2 max-h-60">
              {activeMessages.map((m) => (
                <div key={m.id} className={`flex flex-col ${m.senderRole === 'admin' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-3 py-2 rounded-xl text-xs max-w-[80%] ${m.senderRole === 'admin' ? 'bg-[#054223] text-white' : 'bg-slate-100 text-[#101f16]'}`}>
                    <div className="font-bold text-[10px] opacity-75">{m.senderName}</div>
                    <div>{m.body}</div>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleAdminChatReply} className="flex gap-2">
              <input
                value={chatReply}
                onChange={(e) => setChatReply(e.target.value)}
                placeholder="Type reply to customer..."
                className="flex-1 px-3 py-2 rounded-lg border text-xs bg-transparent"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#054223] text-white text-xs font-bold">
                Send
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {/* 3. WhatsApp Notifications */}
      {subTab === 'whatsapp' ? (
        <div className={`p-5 rounded-2xl border flex flex-col gap-4 ${cardClass}`}>
          {!integrations.whatsapp ? (
            <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
              {INTEGRATION_UNAVAILABLE_MESSAGE}
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={waTestPhone}
              disabled={!integrations.whatsapp}
              onChange={(e) => setWaTestPhone(e.target.value)}
              placeholder="03001234567"
              className="px-3 py-1.5 rounded-lg border text-xs bg-transparent disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              type="button"
              disabled={!integrations.whatsapp}
              onClick={handleSendWhatsAppTest}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#054223] text-white text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              Test Order Confirmation Template
            </button>
          </div>
          <div className="text-[11px] text-[#526558]">
            Set <code>WHATSAPP_CLOUD_TOKEN</code> and <code>WHATSAPP_PHONE_NUMBER_ID</code> on the server when ready to enable live Meta Cloud API delivery.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Order</th>
                  <th className="text-left py-2">Phone</th>
                  <th className="text-left py-2">Template</th>
                  <th className="text-left py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {waLogs.map((l) => (
                  <tr key={l.id} className="border-b last:border-b-0">
                    <td className="py-2 font-bold">{l.orderId}</td>
                    <td className="py-2">{l.phone}</td>
                    <td className="py-2">{l.templateName}</td>
                    <td className="py-2 font-bold">{l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* 4. Multi-Vendor Management */}
      {subTab === 'vendors' ? (
        <div className={`p-5 rounded-2xl border flex flex-col gap-4 ${cardClass}`}>
          <h3 className="text-sm font-extrabold">Vendor Approvals &amp; Commissions ({vendors.length})</h3>
          {vendors.length === 0 ? (
            <p className={`text-xs ${mutedText}`}>No vendor applications yet. Customers can register from the Marketplace button.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {vendors.map((v) => (
                <div key={v.id} className="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-extrabold">{v.storeName} ({v.status})</div>
                    <div className={mutedText}>{v.email} · Commission: {v.commissionRatePercent}%</div>
                  </div>
                  <div className="flex gap-1.5">
                    {(['approved', 'suspended', 'rejected'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          const next = vendors.map((x) => (x.id === v.id ? { ...x, status: st } : x));
                          saveVendors(next);
                          setVendors(next);
                          flash(`${v.storeName} marked ${st}.`);
                        }}
                        className="px-2.5 py-1 rounded-lg border text-[11px] font-bold capitalize"
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="pt-2 border-t text-xs">
            <div className="font-extrabold mb-2">Payout Requests ({payouts.length})</div>
            {payouts.map((p) => (
              <div key={p.id} className="flex justify-between items-center py-1.5">
                <span>{p.storeName} — Rs. {p.amountPkr.toLocaleString()} ({p.status})</span>
                {p.status === 'requested' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const next = payouts.map((x) => (x.id === p.id ? { ...x, status: 'paid' as const } : x));
                      saveVendorPayouts(next);
                      setPayouts(next);
                      flash('Payout marked paid.');
                    }}
                    className="px-2 py-1 rounded bg-[#054223] text-white text-[10px] font-bold"
                  >
                    Mark Paid
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* 5. Multi-Currency Rates */}
      {subTab === 'currency' ? (
        <div className={`p-5 rounded-2xl border flex flex-col gap-3 ${cardClass}`}>
          <h3 className="text-sm font-extrabold">Exchange Rates (Base Currency: PKR)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {rates.map((r, idx) => (
              <label key={r.code} className="p-3 rounded-xl border flex flex-col gap-1">
                <span className="font-extrabold">{r.code} ({r.symbol}) — {r.label}</span>
                <input
                  type="number"
                  step="0.0001"
                  disabled={r.code === 'PKR'}
                  value={r.rateFromPkr}
                  onChange={(e) => {
                    const next = rates.map((x, i) =>
                      i === idx ? { ...x, rateFromPkr: Number(e.target.value || x.rateFromPkr) } : x
                    );
                    setRates(next);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border bg-transparent"
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              saveCurrencyRates(rates);
              flash('Currency exchange rates saved. Historical orders remain unchanged.');
            }}
            className="self-start px-4 py-2 rounded-lg bg-[#054223] text-white text-xs font-bold"
          >
            Save Rates
          </button>
        </div>
      ) : null}

      {/* 6. Reviewed Multi-Language Translations */}
      {subTab === 'languages' ? (
        <div className={`p-5 rounded-2xl border flex flex-col gap-3 text-xs ${cardClass}`}>
          <h3 className="text-sm font-extrabold">Reviewed Product Translations (EN / UR / AR)</h3>
          <p className={mutedText}>Translations are never auto-overwritten without admin review.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={trForm.productId}
              onChange={(e) => setTrForm({ ...trForm, productId: e.target.value })}
              className="px-3 py-2 rounded-lg border bg-transparent"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            <select
              value={trForm.lang}
              onChange={(e) => setTrForm({ ...trForm, lang: e.target.value as 'ur' | 'ar' })}
              className="px-3 py-2 rounded-lg border bg-transparent"
            >
              <option value="ur">Urdu (RTL)</option>
              <option value="ar">Arabic (RTL)</option>
            </select>
            <input
              placeholder="Translated Title"
              value={trForm.title}
              onChange={(e) => setTrForm({ ...trForm, title: e.target.value })}
              className="px-3 py-2 rounded-lg border bg-transparent"
            />
            <input
              placeholder="Translated Description"
              value={trForm.desc}
              onChange={(e) => setTrForm({ ...trForm, desc: e.target.value })}
              className="px-3 py-2 rounded-lg border bg-transparent"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!trForm.title.trim()) return;
              setTranslations(
                saveProductTranslation({
                  productId: trForm.productId,
                  languageCode: trForm.lang,
                  title: trForm.title.trim(),
                  description: trForm.desc.trim(),
                  reviewedByAdmin: true,
                  updatedAt: new Date().toISOString(),
                })
              );
              setTrForm({ ...trForm, title: '', desc: '' });
              flash('Reviewed translation saved.');
            }}
            className="self-start px-4 py-2 rounded-lg bg-[#054223] text-white font-bold"
          >
            Approve &amp; Save Translation
          </button>
          <div className="text-[11px]">{translations.length} reviewed translation(s) stored.</div>
        </div>
      ) : null}

      {/* 7. Automated Inventory Ledger */}
      {subTab === 'inventory' ? (
        <div className={`p-5 rounded-2xl border flex flex-col gap-3 text-xs ${cardClass}`}>
          <h3 className="text-sm font-extrabold">Stock Movement Ledger ({movements.length})</h3>
          {movements.length === 0 ? (
            <p className={mutedText}>Automatic order deductions, cancellations, and manual restocks appear here.</p>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Product</th>
                  <th className="text-left py-2">Reason</th>
                  <th className="text-right py-2">Delta</th>
                  <th className="text-right py-2">New Stock</th>
                </tr>
              </thead>
              <tbody>
                {movements.slice(0, 20).map((m) => (
                  <tr key={m.id} className="border-b last:border-b-0">
                    <td className="py-2 font-bold">{m.productTitle}</td>
                    <td className="py-2">{m.reason}</td>
                    <td className="py-2 text-right font-bold">{m.delta > 0 ? `+${m.delta}` : m.delta}</td>
                    <td className="py-2 text-right">{m.newStock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : null}

      {/* 8. Product Personalization Field Builder */}
      {subTab === 'personalization' ? (
        <div className={`p-5 rounded-2xl border flex flex-col gap-3 text-xs ${cardClass}`}>
          <h3 className="text-sm font-extrabold">Global Personalization Fields ({persFields.length})</h3>
          <div className="flex flex-wrap gap-2">
            <input
              placeholder="Field Label (e.g. Gift Engraving)"
              value={newFieldLabel}
              onChange={(e) => setNewFieldLabel(e.target.value)}
              className="px-3 py-1.5 rounded-lg border bg-transparent"
            />
            <input
              type="number"
              min={0}
              placeholder="Extra Charge (PKR)"
              value={newFieldCharge}
              onChange={(e) => setNewFieldCharge(e.target.value)}
              className="w-36 px-3 py-1.5 rounded-lg border bg-transparent"
            />
            <button
              type="button"
              onClick={() => {
                if (!newFieldLabel.trim()) return;
                const next: PersonalizationField[] = [
                  ...persFields,
                  {
                    id: `pf-${Date.now()}`,
                    productId: '*',
                    label: newFieldLabel.trim(),
                    fieldType: 'text',
                    required: false,
                    maxLength: 50,
                    extraChargePkr: Math.max(0, Number(newFieldCharge || 0)),
                    options: [],
                    enabled: true,
                  },
                ];
                savePersonalizationFields(next);
                setPersFields(next);
                setNewFieldLabel('');
                flash('Added personalization field.');
              }}
              className="px-4 py-1.5 rounded-lg bg-[#054223] text-white font-bold"
            >
              Add Field
            </button>
          </div>
          <div className="flex flex-col gap-2">
            {persFields.map((f) => (
              <div key={f.id} className="p-2.5 rounded-xl border flex justify-between items-center">
                <span><strong>{f.label}</strong> ({f.fieldType}) · +Rs. {f.extraChargePkr}</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = persFields.map((x) => (x.id === f.id ? { ...x, enabled: !x.enabled } : x));
                    savePersonalizationFields(next);
                    setPersFields(next);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${f.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                >
                  {f.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* 9. Subscriptions & Memberships */}
      {subTab === 'plans' ? (
        <div className="flex flex-col gap-4 text-xs">
          {!integrations.stripe && !integrations.paypal ? (
            <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
              Automated Stripe / PayPal billing: {INTEGRATION_UNAVAILABLE_MESSAGE}
            </div>
          ) : null}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-4 rounded-2xl border ${cardClass}`}>
              <h3 className="text-sm font-extrabold mb-2 flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4 text-[#054223]" />
                Subscription Plans ({subPlans.length})
              </h3>
              {subPlans.map((p) => (
                <div key={p.id} className="py-2 border-b last:border-b-0 flex justify-between">
                  <span className="font-bold">{p.name} ({p.interval})</span>
                  <span>Rs. {p.pricePkr.toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className={`p-4 rounded-2xl border ${cardClass}`}>
              <h3 className="text-sm font-extrabold mb-2 flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-[#f6c431]" />
                Membership Tiers ({memPlans.length})
              </h3>
              {memPlans.map((m) => (
                <div key={m.id} className="py-2 border-b last:border-b-0 flex justify-between">
                  <span className="font-bold">{m.tier} ({m.discountPercent}% off)</span>
                  <span>Rs. {m.priceMonthlyPkr.toLocaleString()}/mo</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
