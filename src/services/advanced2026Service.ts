import {
  DEFAULT_CURRENCY_RATES,
  DEFAULT_MEMBERSHIP_PLANS,
  createDefaultFeatureToggles,
  type AdvancedFeatureKey,
  type AdvancedFeatureToggle,
  type BillingInterval,
  type CurrencyRateConfig,
  type MembershipPlan,
  type PersonalizationField,
  type SupportedCurrency,
  type SupportedLanguage,
  type VendorRecord,
  computeNextBillingDate,
} from './advanced2026Math';

const KEYS = {
  toggles: 'km_adv_toggles_v1',
  currency: 'km_adv_currency_v1',
  rates: 'km_adv_currency_rates_v1',
  language: 'km_adv_language_v1',
  browsingConsent: 'km_adv_browsing_consent_v1',
  browsingHistory: 'km_adv_browsing_history_v1',
  recentSearches: 'km_adv_recent_searches_v1',
  chatConversations: 'km_adv_chat_convs_v1',
  chatMessages: 'km_adv_chat_msgs_v1',
  vendors: 'km_adv_vendors_v1',
  payouts: 'km_adv_vendor_payouts_v1',
  translations: 'km_adv_translations_v1',
  subscriptionPlans: 'km_adv_sub_plans_v1',
  customerSubs: 'km_adv_cust_subs_v1',
  membershipPlans: 'km_adv_mem_plans_v1',
  customerMembership: 'km_adv_cust_mem_v1',
  inventoryMovements: 'km_adv_inv_moves_v1',
  personalizationFields: 'km_adv_pers_fields_v1',
  whatsappLogs: 'km_adv_wa_logs_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

// BroadcastChannel for real-time cross-tab sync (Live Chat & Inventory)
const rtChannel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('karar_matab_realtime_v1')
    : null;

export function broadcastEvent(type: string, payload?: unknown): void {
  try {
    rtChannel?.postMessage({ type, payload, at: Date.now() });
  } catch {
    // ignore
  }
}

export function subscribeRealtimeEvents(handler: (event: { type: string; payload?: unknown }) => void): () => void {
  if (!rtChannel) return () => {};
  const listener = (ev: MessageEvent) => handler(ev.data);
  rtChannel.addEventListener('message', listener);
  return () => rtChannel.removeEventListener('message', listener);
}

// Feature toggles
export function loadFeatureToggles(): AdvancedFeatureToggle[] {
  const saved = readJson<AdvancedFeatureToggle[]>(KEYS.toggles, []);
  const defaults = createDefaultFeatureToggles();
  if (saved.length === 0) return defaults;
  const map = new Map(saved.map((t) => [t.key, t]));
  return defaults.map((d) => map.get(d.key) ?? d);
}
export function setFeatureToggle(key: AdvancedFeatureKey, enabled: boolean): AdvancedFeatureToggle[] {
  const next = loadFeatureToggles().map((t) =>
    t.key === key ? { ...t, enabled, updatedAt: new Date().toISOString() } : t
  );
  writeJson(KEYS.toggles, next);
  broadcastEvent('toggles_updated');
  return next;
}

// Currency & Language
export function loadSelectedCurrency(): SupportedCurrency {
  return readJson<SupportedCurrency>(KEYS.currency, 'PKR');
}
export function saveSelectedCurrency(c: SupportedCurrency): void {
  writeJson(KEYS.currency, c);
}
export function loadCurrencyRates(): CurrencyRateConfig[] {
  return readJson<CurrencyRateConfig[]>(KEYS.rates, DEFAULT_CURRENCY_RATES);
}
export function saveCurrencyRates(rates: CurrencyRateConfig[]): void {
  writeJson(KEYS.rates, rates);
}
export function loadSelectedLanguage(): SupportedLanguage {
  return readJson<SupportedLanguage>(KEYS.language, 'en');
}
export function saveSelectedLanguage(l: SupportedLanguage): void {
  writeJson(KEYS.language, l);
}

// Browsing consent & history (AI Recommendations)
export function loadBrowsingConsent(): boolean {
  return readJson<boolean>(KEYS.browsingConsent, true);
}
export function saveBrowsingConsent(consent: boolean): void {
  writeJson(KEYS.browsingConsent, consent);
  if (!consent) writeJson(KEYS.browsingHistory, []);
}
export function loadBrowsingHistoryIds(): string[] {
  return readJson<string[]>(KEYS.browsingHistory, []);
}
export function recordProductView(productId: string): void {
  if (!loadBrowsingConsent()) return;
  const prev = loadBrowsingHistoryIds().filter((id) => id !== productId);
  writeJson(KEYS.browsingHistory, [productId, ...prev].slice(0, 30));
}

// Recent searches
export function loadRecentSearches(): string[] {
  return readJson<string[]>(KEYS.recentSearches, []);
}
export function pushRecentSearch(query: string): string[] {
  const clean = query.trim();
  if (!clean) return loadRecentSearches();
  const next = [clean, ...loadRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
  writeJson(KEYS.recentSearches, next);
  return next;
}

// Live Chat
export interface ChatConversation {
  id: string;
  customerName: string;
  customerEmail: string;
  assignedAdminEmail?: string;
  status: 'open' | 'pending' | 'resolved' | 'closed';
  unreadAdminCount: number;
  unreadCustomerCount: number;
  lastMessageAt: string;
}
export interface ChatMessage {
  id: string;
  conversationId: string;
  senderRole: 'customer' | 'admin' | 'system';
  senderName: string;
  body: string;
  attachmentName?: string;
  attachmentUrl?: string;
  createdAt: string;
}
export function loadChatConversations(): ChatConversation[] {
  return readJson<ChatConversation[]>(KEYS.chatConversations, []);
}
export function loadChatMessages(conversationId?: string): ChatMessage[] {
  const all = readJson<ChatMessage[]>(KEYS.chatMessages, []);
  return conversationId ? all.filter((m) => m.conversationId === conversationId) : all;
}
export function sendChatMessage(params: {
  conversationId: string;
  customerName: string;
  customerEmail?: string;
  senderRole: 'customer' | 'admin';
  senderName: string;
  body: string;
  attachmentName?: string;
  attachmentUrl?: string;
}): ChatMessage {
  const now = new Date().toISOString();
  const convs = loadChatConversations();
  let conv = convs.find((c) => c.id === params.conversationId);
  if (!conv) {
    conv = {
      id: params.conversationId,
      customerName: params.customerName,
      customerEmail: params.customerEmail || '',
      status: 'open',
      unreadAdminCount: 0,
      unreadCustomerCount: 0,
      lastMessageAt: now,
    };
    convs.unshift(conv);
  }
  conv.lastMessageAt = now;
  if (params.senderRole === 'customer') conv.unreadAdminCount += 1;
  else conv.unreadCustomerCount += 1;
  writeJson(KEYS.chatConversations, convs);

  const msg: ChatMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    conversationId: params.conversationId,
    senderRole: params.senderRole,
    senderName: params.senderName,
    body: params.body,
    attachmentName: params.attachmentName,
    attachmentUrl: params.attachmentUrl,
    createdAt: now,
  };
  const all = readJson<ChatMessage[]>(KEYS.chatMessages, []);
  writeJson(KEYS.chatMessages, [...all, msg]);
  broadcastEvent('chat_message', msg);
  return msg;
}
export function updateChatConversationStatus(
  id: string,
  patch: Partial<Pick<ChatConversation, 'status' | 'assignedAdminEmail' | 'unreadAdminCount' | 'unreadCustomerCount'>>
): ChatConversation[] {
  const next = loadChatConversations().map((c) => (c.id === id ? { ...c, ...patch } : c));
  writeJson(KEYS.chatConversations, next);
  broadcastEvent('chat_updated');
  return next;
}

// Multi-Vendor Marketplace
export interface VendorPayoutRequest {
  id: string;
  vendorId: string;
  storeName: string;
  amountPkr: number;
  payoutMethod: string;
  accountReference: string;
  status: 'requested' | 'approved' | 'paid' | 'rejected';
  requestedAt: string;
}
export function loadVendors(): VendorRecord[] {
  return readJson<VendorRecord[]>(KEYS.vendors, []);
}
export function saveVendors(list: VendorRecord[]): void {
  writeJson(KEYS.vendors, list);
}
export function loadVendorPayouts(): VendorPayoutRequest[] {
  return readJson<VendorPayoutRequest[]>(KEYS.payouts, []);
}
export function saveVendorPayouts(list: VendorPayoutRequest[]): void {
  writeJson(KEYS.payouts, list);
}

// Reviewed Translations (NO auto-translation without admin review)
export interface ProductTranslation {
  productId: string;
  languageCode: SupportedLanguage;
  title: string;
  description: string;
  reviewedByAdmin: boolean;
  updatedAt: string;
}
export function loadProductTranslations(): ProductTranslation[] {
  return readJson<ProductTranslation[]>(KEYS.translations, []);
}
export function saveProductTranslation(entry: ProductTranslation): ProductTranslation[] {
  const list = loadProductTranslations().filter(
    (t) => !(t.productId === entry.productId && t.languageCode === entry.languageCode)
  );
  const next = [entry, ...list];
  writeJson(KEYS.translations, next);
  return next;
}

// Subscriptions
export interface SubscriptionPlan {
  id: string;
  name: string;
  interval: BillingInterval;
  pricePkr: number;
  discountPercent: number;
  active: boolean;
}
export interface CustomerSubscription {
  id: string;
  planId: string;
  planName: string;
  interval: BillingInterval;
  pricePkr: number;
  customerEmail: string;
  status: 'active' | 'paused' | 'cancelled';
  nextBillingAt: string;
  createdAt: string;
}
export function loadSubscriptionPlans(): SubscriptionPlan[] {
  return readJson<SubscriptionPlan[]>(KEYS.subscriptionPlans, [
    { id: 'sub-weekly-wellness', name: 'Weekly Herbal Refill', interval: 'weekly', pricePkr: 899, discountPercent: 5, active: true },
    { id: 'sub-monthly-immunity', name: 'Monthly Family Immunity Box', interval: 'monthly', pricePkr: 2799, discountPercent: 12, active: true },
    { id: 'sub-yearly-vip', name: 'Yearly Complete Hikmat Care', interval: 'yearly', pricePkr: 26999, discountPercent: 20, active: true },
  ]);
}
export function saveSubscriptionPlans(plans: SubscriptionPlan[]): void {
  writeJson(KEYS.subscriptionPlans, plans);
}
export function loadCustomerSubscriptions(): CustomerSubscription[] {
  return readJson<CustomerSubscription[]>(KEYS.customerSubs, []);
}
export function createCustomerSubscription(plan: SubscriptionPlan, email: string): CustomerSubscription[] {
  const now = new Date().toISOString();
  const sub: CustomerSubscription = {
    id: `csub-${Date.now()}`,
    planId: plan.id,
    planName: plan.name,
    interval: plan.interval,
    pricePkr: plan.pricePkr,
    customerEmail: email || 'guest@kararmatab.com',
    status: 'active',
    nextBillingAt: computeNextBillingDate(now, plan.interval),
    createdAt: now,
  };
  const next = [sub, ...loadCustomerSubscriptions()];
  writeJson(KEYS.customerSubs, next);
  return next;
}
export function updateCustomerSubscriptionStatus(id: string, status: CustomerSubscription['status']): CustomerSubscription[] {
  const next = loadCustomerSubscriptions().map((s) => (s.id === id ? { ...s, status } : s));
  writeJson(KEYS.customerSubs, next);
  return next;
}

// Memberships
export interface CustomerMembershipRecord {
  planId: string;
  tier: MembershipPlan['tier'];
  customerEmail: string;
  status: 'active' | 'cancelled';
  startedAt: string;
  expiresAt: string;
}
export function loadMembershipPlans(): MembershipPlan[] {
  return readJson<MembershipPlan[]>(KEYS.membershipPlans, DEFAULT_MEMBERSHIP_PLANS);
}
export function saveMembershipPlans(plans: MembershipPlan[]): void {
  writeJson(KEYS.membershipPlans, plans);
}
export function loadCustomerMembership(email?: string): CustomerMembershipRecord | null {
  const all = readJson<CustomerMembershipRecord[]>(KEYS.customerMembership, []);
  if (!email) return all[0] ?? null;
  return all.find((m) => m.customerEmail.toLowerCase() === email.toLowerCase()) ?? null;
}
export function saveCustomerMembership(plan: MembershipPlan, email: string): CustomerMembershipRecord {
  const now = new Date();
  const exp = new Date(now);
  exp.setMonth(exp.getMonth() + 1);
  const rec: CustomerMembershipRecord = {
    planId: plan.id,
    tier: plan.tier,
    customerEmail: email || 'guest@kararmatab.com',
    status: 'active',
    startedAt: now.toISOString(),
    expiresAt: exp.toISOString(),
  };
  const rest = readJson<CustomerMembershipRecord[]>(KEYS.customerMembership, []).filter(
    (m) => m.customerEmail.toLowerCase() !== rec.customerEmail.toLowerCase()
  );
  writeJson(KEYS.customerMembership, [rec, ...rest]);
  return rec;
}

// Automated Inventory Ledger
export interface InventoryMovementRecord {
  id: string;
  productId: string;
  productTitle: string;
  previousStock: number;
  delta: number;
  newStock: number;
  reason: 'order_confirmed' | 'order_cancelled' | 'manual_adjust' | 'bulk_adjust' | 'restock';
  orderCode?: string;
  actorEmail: string;
  createdAt: string;
}
export function loadInventoryMovements(): InventoryMovementRecord[] {
  return readJson<InventoryMovementRecord[]>(KEYS.inventoryMovements, []);
}
export function recordInventoryMovement(entry: Omit<InventoryMovementRecord, 'id' | 'createdAt'>): InventoryMovementRecord[] {
  const rec: InventoryMovementRecord = {
    ...entry,
    id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    createdAt: new Date().toISOString(),
  };
  const next = [rec, ...loadInventoryMovements()].slice(0, 200);
  writeJson(KEYS.inventoryMovements, next);
  broadcastEvent('inventory_moved', rec);
  return next;
}

// Personalization Fields
export function loadPersonalizationFields(productId?: string): PersonalizationField[] {
  const all = readJson<PersonalizationField[]>(KEYS.personalizationFields, [
    {
      id: 'pf-gift-note',
      productId: '*',
      label: 'Custom Gift Label / Name',
      fieldType: 'text',
      required: false,
      maxLength: 40,
      extraChargePkr: 150,
      options: [],
      enabled: true,
    },
    {
      id: 'pf-pack-finish',
      productId: '*',
      label: 'Jar Ribbon Color',
      fieldType: 'color',
      required: false,
      maxLength: 20,
      extraChargePkr: 0,
      options: ['Emerald Green', 'Royal Gold', 'Cream Linen'],
      enabled: true,
    },
  ]);
  return productId
    ? all.filter((f) => f.enabled && (f.productId === '*' || f.productId === productId))
    : all;
}
export function savePersonalizationFields(fields: PersonalizationField[]): void {
  writeJson(KEYS.personalizationFields, fields);
}

// WhatsApp Logs
export interface WhatsAppLogEntry {
  id: string;
  orderId: string;
  phone: string;
  eventType: string;
  templateName: string;
  status: 'sent' | 'queued_not_configured' | 'failed' | 'skipped_no_consent';
  retryCount: number;
  messagePreview: string;
  error?: string;
  createdAt: string;
}
export function loadWhatsAppLogs(): WhatsAppLogEntry[] {
  return readJson<WhatsAppLogEntry[]>(KEYS.whatsappLogs, []);
}
export function appendWhatsAppLog(entry: WhatsAppLogEntry): WhatsAppLogEntry[] {
  const next = [entry, ...loadWhatsAppLogs()].slice(0, 150);
  writeJson(KEYS.whatsappLogs, next);
  return next;
}
