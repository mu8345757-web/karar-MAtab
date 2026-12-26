import type { CartItem, OrderReceipt, Product } from '../types';

// ============================================================================
// 0. Feature Toggle Registry (all 14 modules)
// ============================================================================
export type AdvancedFeatureKey =
  | 'ai_recommendations'
  | 'ai_assistant'
  | 'smart_search'
  | 'voice_search'
  | 'whatsapp_notifications'
  | 'live_chat'
  | 'multi_vendor'
  | 'multi_currency'
  | 'multi_language'
  | 'pwa'
  | 'subscriptions'
  | 'memberships'
  | 'automated_inventory'
  | 'product_personalization';

export interface AdvancedFeatureToggle {
  key: AdvancedFeatureKey;
  label: string;
  description: string;
  enabled: boolean;
  updatedAt: string;
}

export function createDefaultFeatureToggles(): AdvancedFeatureToggle[] {
  const now = new Date().toISOString();
  return [
    { key: 'ai_recommendations', label: 'AI Product Recommendations', description: 'Related, frequently bought, trending, and consent-based personalized suggestions.', enabled: true, updatedAt: now },
    { key: 'ai_assistant', label: 'AI Shopping Assistant', description: 'Floating chat assistant powered by server-side Gemini API.', enabled: true, updatedAt: now },
    { key: 'smart_search', label: 'Smart Search', description: 'Autocomplete, typo correction, SKU/tag/category search, price & sort filters.', enabled: true, updatedAt: now },
    { key: 'voice_search', label: 'Voice Search', description: 'Browser speech-to-text search supporting EN, UR, and AR.', enabled: true, updatedAt: now },
    { key: 'whatsapp_notifications', label: 'WhatsApp Order Notifications', description: 'Optional Meta WhatsApp Cloud API notifications (disabled until configured).', enabled: false, updatedAt: now },
    { key: 'live_chat', label: 'Live Chat Support', description: 'Real-time customer-to-admin messaging with attachments and status tracking.', enabled: true, updatedAt: now },
    { key: 'multi_vendor', label: 'Multi-Vendor Marketplace', description: 'Vendor onboarding, isolated dashboards, commission splits, and payouts.', enabled: true, updatedAt: now },
    { key: 'multi_currency', label: 'Multi-Currency Support', description: 'Display conversion across PKR, USD, EUR, GBP, and AED with order snapshots.', enabled: true, updatedAt: now },
    { key: 'multi_language', label: 'Multi-Language Store (RTL)', description: 'English, Urdu, and Arabic UI with RTL layout and reviewed product translations.', enabled: true, updatedAt: now },
    { key: 'pwa', label: 'PWA & Offline Mode', description: 'Installable manifest, service worker, splash screen, and safe offline fallback.', enabled: true, updatedAt: now },
    { key: 'subscriptions', label: 'Subscription Products', description: 'Weekly, monthly, and yearly recurring product plans with pause/cancel.', enabled: true, updatedAt: now },
    { key: 'memberships', label: 'Membership System', description: 'Free, Basic, Premium, and VIP membership tiers with exclusive discounts.', enabled: true, updatedAt: now },
    { key: 'automated_inventory', label: 'Automated Inventory', description: 'Oversell protection, automatic order reduction/restoration, and stock ledger.', enabled: true, updatedAt: now },
    { key: 'product_personalization', label: 'Product Personalization', description: 'Custom text, names, messages, colors, sizes, image upload, and surcharges.', enabled: true, updatedAt: now },
  ];
}

// ============================================================================
// 1. AI Product Recommendations
// ============================================================================
export interface RecommendationBundle {
  related: Product[];
  frequentlyBoughtTogether: Product[];
  similar: Product[];
  trending: Product[];
  personalized: Product[];
  isPersonalized: boolean;
}

export function computeProductRecommendations(params: {
  sourceProduct?: Product | null;
  allProducts: Product[];
  orders?: OrderReceipt[];
  browsingHistoryIds?: string[];
  consentGranted?: boolean;
  limit?: number;
}): RecommendationBundle {
  const {
    sourceProduct,
    allProducts,
    orders = [],
    browsingHistoryIds = [],
    consentGranted = false,
    limit = 4,
  } = params;

  const activeProducts = allProducts.filter((p) => !p.isUpcoming && p.stockStatus !== 'upcoming');
  const sourceId = sourceProduct?.id ?? '';

  // Related & Similar by category + tags + mizaj
  const relatedScored = activeProducts
    .filter((p) => p.id !== sourceId)
    .map((p) => {
      let score = 0;
      if (sourceProduct) {
        if (p.category === sourceProduct.category) score += 5;
        if (p.mizaj && sourceProduct.mizaj && p.mizaj === sourceProduct.mizaj) score += 2;
        const srcTags = new Set((sourceProduct.tags ?? []).map((t) => t.toLowerCase()));
        for (const tag of p.tags ?? []) {
          if (srcTags.has(tag.toLowerCase())) score += 2;
        }
        if ((sourceProduct.relatedProductIds ?? []).includes(p.id)) score += 6;
      }
      return { p, score };
    })
    .sort((a, b) => b.score - a.score || b.p.rating - a.p.rating);

  const related = relatedScored.slice(0, limit).map((x) => x.p);

  const similar = sourceProduct
    ? activeProducts
        .filter((p) => p.id !== sourceId)
        .map((p) => ({
          p,
          diff: Math.abs(p.price - sourceProduct.price) + (p.category === sourceProduct.category ? 0 : 2000),
        }))
        .sort((a, b) => a.diff - b.diff)
        .slice(0, limit)
        .map((x) => x.p)
    : related.slice(0, limit);

  // Co-occurrence from real orders
  const coCounts = new Map<string, number>();
  const globalCounts = new Map<string, number>();
  for (const order of orders) {
    if ((order.status || '').toLowerCase().includes('cancel')) continue;
    const ids = (order.items || []).map((it) => it.id);
    for (const id of ids) {
      globalCounts.set(id, (globalCounts.get(id) ?? 0) + 1);
    }
    if (sourceId && ids.includes(sourceId)) {
      for (const id of ids) {
        if (id !== sourceId) {
          coCounts.set(id, (coCounts.get(id) ?? 0) + 1);
        }
      }
    }
  }

  const byId = new Map(activeProducts.map((p) => [p.id, p]));
  let frequentlyBoughtTogether = Array.from(coCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => byId.get(id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, limit);

  if (frequentlyBoughtTogether.length === 0) {
    frequentlyBoughtTogether = related.slice(0, limit);
  }

  const trending = [...activeProducts]
    .sort((a, b) => {
      const ca = globalCounts.get(a.id) ?? 0;
      const cb = globalCounts.get(b.id) ?? 0;
      if (cb !== ca) return cb - ca;
      return (b.reviewsCount || 0) - (a.reviewsCount || 0);
    })
    .slice(0, limit);

  let personalized: Product[] = [];
  if (consentGranted && browsingHistoryIds.length > 0) {
    const viewedCategories = new Set<string>();
    const viewedSet = new Set(browsingHistoryIds);
    for (const id of browsingHistoryIds) {
      const p = byId.get(id);
      if (p) viewedCategories.add(p.category);
    }
    personalized = activeProducts
      .filter((p) => p.id !== sourceId)
      .map((p) => ({
        p,
        score:
          (viewedCategories.has(p.category) ? 4 : 0) +
          (viewedSet.has(p.id) ? 1 : 0) +
          (globalCounts.get(p.id) ?? 0) * 0.5 +
          (p.isFeatured ? 1.5 : 0),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.p);
  } else {
    // Non-personalized guest recommendations
    personalized = trending;
  }

  return {
    related,
    frequentlyBoughtTogether,
    similar,
    trending,
    personalized,
    isPersonalized: consentGranted && browsingHistoryIds.length > 0,
  };
}

// ============================================================================
// 3. Smart Search with Levenshtein Typo Correction
// ============================================================================
export function levenshteinDistance(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export interface SmartSearchOptions {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sortBy?: 'relevance' | 'price-asc' | 'price-desc' | 'rating';
}

export function runSmartSearch(
  products: Product[],
  rawQuery: string,
  options: SmartSearchOptions = {}
): { results: Product[]; correctedQuery: string | null } {
  const q = rawQuery.trim().toLowerCase();
  const { category = 'All', minPrice, maxPrice, inStockOnly = false, sortBy = 'relevance' } = options;

  const baseFilter = (p: Product) => {
    if (category !== 'All' && p.category !== category) return false;
    if (typeof minPrice === 'number' && p.price < minPrice) return false;
    if (typeof maxPrice === 'number' && p.price > maxPrice) return false;
    if (inStockOnly && (p.isUpcoming || (p.stockCount ?? 0) === 0)) return false;
    return true;
  };

  if (!q) {
    let results = products.filter(baseFilter);
    if (sortBy === 'price-asc') results = results.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') results = results.sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') results = results.sort((a, b) => b.rating - a.rating);
    return { results, correctedQuery: null };
  }

  const scoreProduct = (p: Product, term: string): number => {
    const title = p.title.toLowerCase();
    const sku = (p.sku || p.id).toLowerCase();
    const cat = `${p.category} ${p.categoryLabel}`.toLowerCase();
    const tags = (p.tags ?? []).join(' ').toLowerCase();
    const desc = `${p.subtitle} ${p.description}`.toLowerCase();

    if (sku === term) return 100;
    if (title.startsWith(term)) return 80;
    if (title.includes(term)) return 65;
    if (sku.includes(term)) return 60;
    if (cat.includes(term)) return 40;
    if (tags.includes(term)) return 35;
    if (desc.includes(term)) return 20;
    return 0;
  };

  let scored = products
    .filter(baseFilter)
    .map((p) => ({ p, score: scoreProduct(p, q) }))
    .filter((x) => x.score > 0);

  let correctedQuery: string | null = null;

  // Typo correction if no direct match found
  if (scored.length === 0 && q.length >= 3) {
    const vocabulary = new Set<string>();
    for (const p of products) {
      p.title
        .toLowerCase()
        .split(/[\s\-()]+/)
        .forEach((w) => {
          if (w.length >= 3) vocabulary.add(w);
        });
      p.category
        .toLowerCase()
        .split(/\s+/)
        .forEach((w) => {
          if (w.length >= 3) vocabulary.add(w);
        });
    }
    let bestWord = '';
    let bestDist = 3;
    for (const word of vocabulary) {
      const d = levenshteinDistance(q, word);
      if (d < bestDist) {
        bestDist = d;
        bestWord = word;
      }
    }
    if (bestWord) {
      correctedQuery = bestWord;
      scored = products
        .filter(baseFilter)
        .map((p) => ({ p, score: scoreProduct(p, bestWord) }))
        .filter((x) => x.score > 0);
    }
  }

  if (sortBy === 'price-asc') scored.sort((a, b) => a.p.price - b.p.price);
  else if (sortBy === 'price-desc') scored.sort((a, b) => b.p.price - a.p.price);
  else if (sortBy === 'rating') scored.sort((a, b) => b.p.rating - a.p.rating);
  else scored.sort((a, b) => b.score - a.score || b.p.rating - a.p.rating);

  return { results: scored.map((x) => x.p), correctedQuery };
}

// ============================================================================
// 5. WhatsApp Notification Validation & Templates
// ============================================================================
export function normalizeWhatsAppPhone(phone: string): { valid: boolean; normalized: string; error?: string } {
  const digits = phone.replace(/[^\d+]/g, '');
  const clean = digits.startsWith('+') ? digits.slice(1) : digits;
  let normalized = clean;
  if (/^03\d{9}$/.test(clean)) {
    normalized = `92${clean.slice(1)}`;
  }
  if (!/^\d{10,15}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Phone number must be 10–15 digits (e.g. 03001234567 or 923001234567).',
    };
  }
  return { valid: true, normalized };
}

export function buildWhatsAppTemplatePayload(params: {
  eventType:
    | 'order_confirmed'
    | 'payment_confirmed'
    | 'processing'
    | 'shipped'
    | 'tracking_added'
    | 'out_for_delivery'
    | 'delivered'
    | 'cancelled';
  orderId: string;
  customerName: string;
  totalPkr?: number;
  trackingNumber?: string;
}): { templateName: string; bodyText: string } {
  const { eventType, orderId, customerName, totalPkr, trackingNumber } = params;
  const map: Record<typeof eventType, { templateName: string; bodyText: string }> = {
    order_confirmed: {
      templateName: 'km_order_confirmed',
      bodyText: `Assalam-o-Alaikum ${customerName}, your Karar Matab order ${orderId} is confirmed${totalPkr ? ` (Rs. ${totalPkr.toLocaleString()})` : ''}.`,
    },
    payment_confirmed: {
      templateName: 'km_payment_confirmed',
      bodyText: `Payment received for your Karar Matab order ${orderId}. Thank you, ${customerName}!`,
    },
    processing: {
      templateName: 'km_order_processing',
      bodyText: `Your Karar Matab order ${orderId} is being carefully packed at our dispensary.`,
    },
    shipped: {
      templateName: 'km_order_shipped',
      bodyText: `Great news ${customerName}! Order ${orderId} has been shipped${trackingNumber ? ` — Tracking: ${trackingNumber}` : ''}.`,
    },
    tracking_added: {
      templateName: 'km_tracking_number',
      bodyText: `Tracking number for order ${orderId}: ${trackingNumber || 'Pending'}.`,
    },
    out_for_delivery: {
      templateName: 'km_out_for_delivery',
      bodyText: `Your Karar Matab order ${orderId} is out for delivery today!`,
    },
    delivered: {
      templateName: 'km_order_delivered',
      bodyText: `Order ${orderId} has been delivered. Wishing you good health, ${customerName}!`,
    },
    cancelled: {
      templateName: 'km_order_cancelled',
      bodyText: `Order ${orderId} has been cancelled. Reply if you need assistance.`,
    },
  };
  return map[eventType];
}

// ============================================================================
// 7. Multi-Vendor Commission & Order Splitting
// ============================================================================
export interface VendorRecord {
  id: string;
  storeName: string;
  ownerName: string;
  email: string;
  phone: string;
  logoUrl?: string;
  bannerUrl?: string;
  description: string;
  commissionRatePercent: number;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  balancePkr: number;
  createdAt: string;
}

export interface VendorSplitLine {
  vendorId: string;
  storeName: string;
  grossAmountPkr: number;
  commissionRatePercent: number;
  commissionAmountPkr: number;
  vendorEarningPkr: number;
  items: CartItem[];
}

export function calculateVendorOrderSplit(
  items: CartItem[],
  productVendorMap: Record<string, string>,
  vendors: VendorRecord[],
  defaultCommissionRate = 12
): VendorSplitLine[] {
  const vendorById = new Map(vendors.map((v) => [v.id, v]));
  const grouped = new Map<string, CartItem[]>();

  for (const item of items) {
    const vid = productVendorMap[item.id] || 'karar-matab-house';
    const arr = grouped.get(vid) ?? [];
    arr.push(item);
    grouped.set(vid, arr);
  }

  return Array.from(grouped.entries()).map(([vendorId, lineItems]) => {
    const vendor = vendorById.get(vendorId);
    const gross = lineItems.reduce((s, it) => s + it.price * it.quantity, 0);
    const rate = vendor ? vendor.commissionRatePercent : defaultCommissionRate;
    const commission = vendorId === 'karar-matab-house' ? 0 : Math.round((gross * rate) / 100);
    return {
      vendorId,
      storeName: vendor?.storeName || 'Karar Matab Official',
      grossAmountPkr: gross,
      commissionRatePercent: vendorId === 'karar-matab-house' ? 0 : rate,
      commissionAmountPkr: commission,
      vendorEarningPkr: gross - commission,
      items: lineItems,
    };
  });
}

// ============================================================================
// 8. Multi-Currency Support (Base: PKR)
// ============================================================================
export type SupportedCurrency = 'PKR' | 'USD' | 'EUR' | 'GBP' | 'AED';

export interface CurrencyRateConfig {
  code: SupportedCurrency;
  symbol: string;
  label: string;
  rateFromPkr: number;
  gatewaySupported: boolean;
}

export const DEFAULT_CURRENCY_RATES: CurrencyRateConfig[] = [
  { code: 'PKR', symbol: 'Rs.', label: 'Pakistani Rupee', rateFromPkr: 1, gatewaySupported: true },
  { code: 'USD', symbol: '$', label: 'US Dollar', rateFromPkr: 0.0036, gatewaySupported: true },
  { code: 'EUR', symbol: '€', label: 'Euro', rateFromPkr: 0.0033, gatewaySupported: true },
  { code: 'GBP', symbol: '£', label: 'British Pound', rateFromPkr: 0.00285, gatewaySupported: true },
  { code: 'AED', symbol: 'AED', label: 'UAE Dirham', rateFromPkr: 0.0132, gatewaySupported: true },
];

export function convertFromPkr(
  amountPkr: number,
  targetCurrency: SupportedCurrency,
  rates: CurrencyRateConfig[] = DEFAULT_CURRENCY_RATES
): number {
  const cfg = rates.find((r) => r.code === targetCurrency) ?? rates[0];
  const converted = Math.max(0, Number(amountPkr || 0)) * cfg.rateFromPkr;
  return targetCurrency === 'PKR' ? Math.round(converted) : Number(converted.toFixed(2));
}

export function formatCurrencyAmount(
  amountPkr: number,
  targetCurrency: SupportedCurrency,
  rates: CurrencyRateConfig[] = DEFAULT_CURRENCY_RATES
): string {
  const cfg = rates.find((r) => r.code === targetCurrency) ?? rates[0];
  const val = convertFromPkr(amountPkr, targetCurrency, rates);
  if (targetCurrency === 'PKR') return `${cfg.symbol} ${val.toLocaleString()}`;
  return `${cfg.symbol} ${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ============================================================================
// 9. Multi-Language Store (EN / UR / AR with RTL)
// ============================================================================
export type SupportedLanguage = 'en' | 'ur' | 'ar';

export function getTextDirection(lang: SupportedLanguage): 'ltr' | 'rtl' {
  return lang === 'ur' || lang === 'ar' ? 'rtl' : 'ltr';
}

export const UI_TRANSLATIONS: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    askAi: 'Ask AI Assistant',
    liveChat: 'Live Support',
    recommendedForYou: 'Recommended For You',
    frequentlyBought: 'Frequently Bought Together',
    searchPlaceholder: 'Search herbs, SKU, category...',
    voiceListening: 'Listening...',
    vendors: 'Marketplace',
    memberships: 'Memberships',
    subscriptions: 'Subscriptions',
  },
  ur: {
    askAi: 'اے آئی اسسٹنٹ سے پوچھیں',
    liveChat: 'لائیو سپورٹ',
    recommendedForYou: 'آپ کے لیے تجویز کردہ',
    frequentlyBought: 'اکثر ایک ساتھ خریدی جانے والی مصنوعات',
    searchPlaceholder: 'جڑی بوٹی، ایس کے یو، کیٹیگری تلاش کریں...',
    voiceListening: 'سن رہا ہے...',
    vendors: 'مارکیٹ پلیس',
    memberships: 'ممبرشپ',
    subscriptions: 'سبسکرپشن',
  },
  ar: {
    askAi: 'اسأل المساعد الذكي',
    liveChat: 'الدعم المباشر',
    recommendedForYou: 'موصى به لك',
    frequentlyBought: 'يُشترى معًا بشكل متكرر',
    searchPlaceholder: 'ابحث عن المنتجات أو الفئة أو الرمز...',
    voiceListening: 'جاري الاستماع...',
    vendors: 'المتاجر',
    memberships: 'العضويات',
    subscriptions: 'الاشتراكات',
  },
};

export function translateUi(key: string, lang: SupportedLanguage): string {
  return UI_TRANSLATIONS[lang]?.[key] ?? UI_TRANSLATIONS.en[key] ?? key;
}

// ============================================================================
// 11. Subscriptions & 12. Memberships
// ============================================================================
export type BillingInterval = 'weekly' | 'monthly' | 'yearly';

export function computeNextBillingDate(fromIso: string, interval: BillingInterval): string {
  const d = new Date(fromIso);
  if (interval === 'weekly') d.setDate(d.getDate() + 7);
  else if (interval === 'monthly') d.setMonth(d.getMonth() + 1);
  else d.setFullYear(d.getFullYear() + 1);
  return d.toISOString();
}

export interface MembershipPlan {
  id: string;
  tier: 'Free' | 'Basic' | 'Premium' | 'VIP';
  priceMonthlyPkr: number;
  discountPercent: number;
  freeShipping: boolean;
  exclusiveAccess: boolean;
  benefits: string[];
  active: boolean;
}

export const DEFAULT_MEMBERSHIP_PLANS: MembershipPlan[] = [
  { id: 'mem-free', tier: 'Free', priceMonthlyPkr: 0, discountPercent: 0, freeShipping: false, exclusiveAccess: false, benefits: ['Standard support', 'Order tracking'], active: true },
  { id: 'mem-basic', tier: 'Basic', priceMonthlyPkr: 499, discountPercent: 5, freeShipping: false, exclusiveAccess: false, benefits: ['5% member discount', 'Priority dispatch'], active: true },
  { id: 'mem-premium', tier: 'Premium', priceMonthlyPkr: 1199, discountPercent: 10, freeShipping: true, exclusiveAccess: true, benefits: ['10% member discount', 'Free nationwide shipping', 'Member-only formulations'], active: true },
  { id: 'mem-vip', tier: 'VIP', priceMonthlyPkr: 2499, discountPercent: 18, freeShipping: true, exclusiveAccess: true, benefits: ['18% VIP discount', 'Free express shipping', 'Dedicated Hakeem desk', 'Early launch access'], active: true },
];

export function evaluateMembershipBenefit(
  subtotalPkr: number,
  tier: MembershipPlan['tier'],
  plans: MembershipPlan[] = DEFAULT_MEMBERSHIP_PLANS
): { discountAmount: number; freeShipping: boolean; exclusiveAccess: boolean; discountPercent: number } {
  const plan = plans.find((p) => p.tier === tier && p.active) ?? plans[0];
  const discountAmount = Math.round((Math.max(0, subtotalPkr) * plan.discountPercent) / 100);
  return {
    discountAmount,
    freeShipping: plan.freeShipping,
    exclusiveAccess: plan.exclusiveAccess,
    discountPercent: plan.discountPercent,
  };
}

// ============================================================================
// 13. Automated Inventory (Oversell Prevention)
// ============================================================================
export function computeAtomicStockTransition(params: {
  currentStock: number;
  delta: number;
  preventOversell?: boolean;
}): { allowed: boolean; newStock: number; error?: string } {
  const current = Math.max(0, Math.floor(params.currentStock));
  const delta = Math.floor(params.delta);
  const preventOversell = params.preventOversell ?? true;
  const candidate = current + delta;
  if (preventOversell && candidate < 0) {
    return {
      allowed: false,
      newStock: current,
      error: `Insufficient stock. Available: ${current}, requested reduction: ${Math.abs(delta)}.`,
    };
  }
  return { allowed: true, newStock: Math.max(0, candidate) };
}

// ============================================================================
// 14. Product Personalization Validator & Pricing
// ============================================================================
export interface PersonalizationField {
  id: string;
  productId: string;
  label: string;
  fieldType: 'text' | 'textarea' | 'color' | 'size' | 'select' | 'image';
  required: boolean;
  maxLength: number;
  extraChargePkr: number;
  options: string[];
  enabled: boolean;
}

export function validatePersonalizationSubmission(
  fields: PersonalizationField[],
  values: Record<string, string>
): { valid: boolean; totalSurchargePkr: number; errors: string[] } {
  const errors: string[] = [];
  let totalSurchargePkr = 0;

  for (const field of fields) {
    if (!field.enabled) continue;
    const raw = (values[field.id] ?? '').trim();
    if (field.required && !raw) {
      errors.push(`${field.label} is required.`);
      continue;
    }
    if (raw) {
      if ((field.fieldType === 'text' || field.fieldType === 'textarea') && raw.length > field.maxLength) {
        errors.push(`${field.label} exceeds max length of ${field.maxLength} characters.`);
        continue;
      }
      if (field.fieldType === 'image' && raw.length > 3_000_000) {
        errors.push(`${field.label} image is too large.`);
        continue;
      }
      totalSurchargePkr += Math.max(0, Number(field.extraChargePkr || 0));
    }
  }

  return { valid: errors.length === 0, totalSurchargePkr, errors };
}
