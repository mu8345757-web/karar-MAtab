import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  calculateAvailableShippingOptions,
  createDefaultShippingConfig,
} from './src/services/shippingMath';
import {
  checkReturnEligibility,
  computeReorderPlan,
  createDefaultReturnPolicy,
  validateRefundTransition,
} from './src/services/accountMath';
import { GoogleGenAI } from '@google/genai';
import {
  computeBestSellingProducts,
  computeChartSeries,
  computeCustomerAnalytics,
  computeLowStockAlerts,
  computeRevenueReport,
  computeSalesAnalytics,
} from './src/services/adminAnalytics';
import {
  DEFAULT_CURRENCY_RATES,
  DEFAULT_MEMBERSHIP_PLANS,
  buildWhatsAppTemplatePayload,
  calculateVendorOrderSplit,
  computeAtomicStockTransition,
  convertFromPkr,
  evaluateMembershipBenefit,
  formatCurrencyAmount,
  normalizeWhatsAppPhone,
  runSmartSearch,
  validatePersonalizationSubmission,
  type CurrencyRateConfig,
  type MembershipPlan,
  type PersonalizationField,
  type SmartSearchOptions,
  type SupportedCurrency,
  type VendorRecord,
} from './src/services/advanced2026Math';
import type {
  AdminManagedCustomer,
  CartItem,
  DateRangePreset,
  OrderReceipt,
  Product,
  ReportGranularity,
  ReturnPolicyConfig,
  ReturnRequest,
  ReturnStatus,
  ShippingConfig,
  ShippingMethodType,
} from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const FALLBACK_PUBLIC_SUPABASE_URL = 'https://esnwsvxpkztdkezcgjtk.supabase.co';
const FALLBACK_PUBLIC_SUPABASE_KEY =
  'sb_publishable_CSgON6Dml6iaak5PfA-0QA_7ROG-iis';

function getPublicSupabaseEnv() {
  const supabaseUrl = (
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    FALLBACK_PUBLIC_SUPABASE_URL
  ).trim();
  const supabaseAnonKey = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    FALLBACK_PUBLIC_SUPABASE_KEY
  ).trim();

  const looksValidUrl =
    /^https?:\/\//i.test(supabaseUrl) &&
    !supabaseUrl.includes('YOUR_PROJECT_ID');
  const looksValidKey =
    supabaseAnonKey.length > 20 &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY');

  return {
    supabaseUrl: looksValidUrl ? supabaseUrl : '',
    supabaseAnonKey: looksValidKey ? supabaseAnonKey : '',
    configured: Boolean(looksValidUrl && looksValidKey),
  };
}

const INTEGRATION_UNAVAILABLE_MESSAGE = 'This integration is currently unavailable.';

function isRealEnvValue(raw: string | undefined): boolean {
  const value = (raw || '').trim();
  if (!value) return false;
  const upper = value.toUpperCase();
  if (
    upper.startsWith('YOUR_') ||
    upper.startsWith('MY_') ||
    upper.includes('PLACEHOLDER') ||
    upper.includes('CHANGEME') ||
    upper === 'TODO'
  ) {
    return false;
  }
  return true;
}

function getOptionalIntegrationsStatus() {
  const whatsapp =
    isRealEnvValue(process.env.WHATSAPP_CLOUD_TOKEN) &&
    isRealEnvValue(process.env.WHATSAPP_PHONE_NUMBER_ID);
  const stripe = isRealEnvValue(process.env.STRIPE_SECRET_KEY);
  const paypal =
    isRealEnvValue(process.env.PAYPAL_CLIENT_ID) &&
    isRealEnvValue(process.env.PAYPAL_CLIENT_SECRET);
  return { whatsapp, stripe, paypal };
}

function injectRuntimeEnvIntoHtml(html: string): string {
  const env = getPublicSupabaseEnv();
  const safeJson = JSON.stringify({
    supabaseUrl: env.supabaseUrl,
    supabaseAnonKey: env.supabaseAnonKey,
  }).replace(/</g, '\\u003c');
  const scriptTag = `<script>window.__KARAR_ENV__=${safeJson};</script>`;
  if (html.includes('</head>')) {
    return html.replace('</head>', `  ${scriptTag}\n  </head>`);
  }
  return `${scriptTag}${html}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));
  const distDir = path.resolve(__dirname, 'dist');
  const distHtmlPath = path.join(distDir, 'index.html');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event !== 'dev' && fs.existsSync(distHtmlPath));

  app.get('/api/config', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ...getPublicSupabaseEnv(),
      integrations: getOptionalIntegrationsStatus(),
    });
  });

  app.get('/api/integrations/status', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getOptionalIntegrationsStatus());
  });

  app.post('/api/shipping/validate-quote', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        country?: string;
        province?: string;
        city?: string;
        methodType?: ShippingMethodType;
        subtotalAfterDiscount?: number;
        totalWeightGrams?: number;
        config?: ShippingConfig;
      };
      const country = String(body.country ?? 'Pakistan').trim();
      const province = String(body.province ?? '').trim();
      const city = String(body.city ?? 'Lahore').trim();
      const methodType = body.methodType;
      const subtotalAfterDiscount = Math.max(
        0,
        Number(body.subtotalAfterDiscount ?? 0)
      );
      const totalWeightGrams = Math.max(0, Number(body.totalWeightGrams ?? 0));
      const config: ShippingConfig =
        body.config && Array.isArray(body.config.methods) && Array.isArray(body.config.zones)
          ? body.config
          : createDefaultShippingConfig();

      if (!methodType) {
        return res.status(400).json({
          verified: false,
          error: 'Shipping method is required.',
        });
      }

      const calc = calculateAvailableShippingOptions({
        country,
        province,
        city,
        subtotalAfterDiscount,
        totalWeightGrams,
        config,
      });

      const chosen = calc.options.find(
        (o) => o.methodType === methodType && o.eligible
      );
      if (!chosen) {
        return res.status(422).json({
          verified: false,
          error:
            'Selected shipping method is not eligible for your delivery location or order subtotal.',
          matchedZoneName: calc.matchedZone?.name ?? '',
        });
      }

      return res.json({
        verified: true,
        cost: chosen.cost,
        isFree: chosen.isFree,
        methodType: chosen.methodType,
        methodName: chosen.name,
        matchedZoneName: chosen.matchedZoneName,
        estimatedDaysLabel: chosen.estimatedDaysLabel,
        estimatedDeliveryDate: chosen.estimatedDeliveryDate,
      });
    } catch {
      return res.status(500).json({
        verified: false,
        error: 'Unable to validate shipping quote on server.',
      });
    }
  });

  app.post('/api/account/validate-reorder', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        orderItems?: CartItem[];
        catalogProducts?: Product[];
      };
      if (!Array.isArray(body.orderItems) || !Array.isArray(body.catalogProducts)) {
        return res.status(400).json({ error: 'orderItems and catalogProducts arrays are required.' });
      }
      const plan = computeReorderPlan(body.orderItems, body.catalogProducts);
      return res.json(plan);
    } catch {
      return res.status(500).json({ error: 'Could not compute reorder availability.' });
    }
  });

  app.post('/api/account/validate-return-request', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        order?: OrderReceipt;
        productId?: string;
        returnQuantity?: number;
        policy?: ReturnPolicyConfig;
        existingRequests?: ReturnRequest[];
      };
      if (!body.order || !body.productId) {
        return res.status(400).json({ eligible: false, reason: 'Order and productId are required.' });
      }
      const result = checkReturnEligibility({
        order: body.order,
        productId: body.productId,
        returnQuantity: Number(body.returnQuantity ?? 1),
        policy: body.policy ?? createDefaultReturnPolicy(),
        existingRequests: Array.isArray(body.existingRequests) ? body.existingRequests : [],
      });
      return res.json(result);
    } catch {
      return res.status(500).json({ eligible: false, reason: 'Server error validating return.' });
    }
  });

  app.post('/api/account/verify-refund-transition', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        nextStatus?: ReturnStatus;
        refundConfirmed?: boolean;
        isAdmin?: boolean;
        policy?: ReturnPolicyConfig;
      };
      if (!body.nextStatus) {
        return res.status(400).json({ allowed: false, error: 'nextStatus is required.' });
      }
      const result = validateRefundTransition({
        nextStatus: body.nextStatus,
        refundConfirmed: Boolean(body.refundConfirmed),
        isAdmin: Boolean(body.isAdmin),
        policy: body.policy ?? createDefaultReturnPolicy(),
      });
      return res.status(result.allowed ? 200 : 403).json(result);
    } catch {
      return res.status(500).json({ allowed: false, error: 'Server error verifying refund status.' });
    }
  });

  app.post('/api/admin/analytics-summary', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        isAdmin?: boolean;
        orders?: OrderReceipt[];
        returnRequests?: ReturnRequest[];
        products?: Product[];
        managedCustomers?: AdminManagedCustomer[];
        preset?: DateRangePreset;
        granularity?: ReportGranularity;
        customStart?: string;
        customEnd?: string;
        defaultLowStockThreshold?: number;
        thresholdOverrides?: Record<string, number>;
      };
      if (!body.isAdmin) {
        return res.status(403).json({
          error: 'Forbidden: Admin authorization is required for sales analytics.',
        });
      }
      const orders = Array.isArray(body.orders) ? body.orders : [];
      const returns = Array.isArray(body.returnRequests) ? body.returnRequests : [];
      const products = Array.isArray(body.products) ? body.products : [];
      const managedCustomers = Array.isArray(body.managedCustomers)
        ? body.managedCustomers
        : [];
      const preset = body.preset ?? '30d';
      const granularity = body.granularity ?? 'daily';

      const sales = computeSalesAnalytics(
        orders,
        returns,
        preset,
        body.customStart,
        body.customEnd
      );
      const revenueReport = computeRevenueReport(
        orders,
        returns,
        products,
        granularity,
        preset,
        body.customStart,
        body.customEnd
      );
      const chartSeries = computeChartSeries(
        orders,
        returns,
        granularity,
        preset,
        body.customStart,
        body.customEnd
      );
      const bestSellers = computeBestSellingProducts(orders, products, {
        preset,
        customStart: body.customStart,
        customEnd: body.customEnd,
      });
      const lowStockAlerts = computeLowStockAlerts(
        products,
        body.thresholdOverrides ?? {},
        typeof body.defaultLowStockThreshold === 'number'
          ? body.defaultLowStockThreshold
          : 5
      );
      const customers = computeCustomerAnalytics(
        orders,
        managedCustomers,
        preset,
        body.customStart,
        body.customEnd
      );

      return res.json({
        sales,
        revenueReport,
        chartSeries,
        bestSellers,
        lowStockAlerts,
        customerStats: {
          totalCustomers: customers.totalCustomers,
          newCustomers: customers.newCustomers,
          activeCustomers: customers.activeCustomers,
          returningCustomers: customers.returningCustomers,
        },
      });
    } catch {
      return res.status(500).json({ error: 'Unable to compute analytics summary.' });
    }
  });

  app.post('/api/admin/update-stock', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        isAdmin?: boolean;
        productId?: string;
        stockCount?: number;
        minStockThreshold?: number;
      };
      if (!body.isAdmin) {
        return res.status(403).json({
          allowed: false,
          error: 'Forbidden: Only authorized admins can adjust inventory.',
        });
      }
      if (!body.productId || typeof body.productId !== 'string') {
        return res.status(400).json({ allowed: false, error: 'productId is required.' });
      }
      const stock = Math.floor(Number(body.stockCount));
      if (!Number.isFinite(stock) || stock < 0) {
        return res.status(400).json({
          allowed: false,
          error: 'stockCount must be a non-negative integer.',
        });
      }
      const threshold = Math.max(0, Math.floor(Number(body.minStockThreshold ?? 5)));
      const stockStatus = stock === 0 ? 'low-stock' : stock <= threshold ? 'low-stock' : 'in-stock';
      return res.json({
        allowed: true,
        productId: body.productId,
        stockCount: stock,
        minStockThreshold: threshold,
        stockStatus,
        alertTriggered: stock <= threshold,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      return res.status(500).json({ allowed: false, error: 'Server error updating stock.' });
    }
  });

  const serverAuditTrail: Array<Record<string, unknown>> = [];

  app.post('/api/admin/log-activity', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        isAdmin?: boolean;
        actorEmail?: string;
        action?: string;
        entityType?: string;
        entityId?: string;
        summary?: string;
      };
      if (!body.isAdmin) {
        return res.status(403).json({ logged: false, error: 'Admin authorization required.' });
      }
      if (!body.action || !body.summary) {
        return res.status(400).json({ logged: false, error: 'action and summary are required.' });
      }
      const entry = {
        id: `srv-log-${Date.now()}`,
        actorEmail: String(body.actorEmail ?? 'admin').slice(0, 120),
        action: String(body.action).slice(0, 80),
        entityType: String(body.entityType ?? 'settings').slice(0, 40),
        entityId: String(body.entityId ?? '').slice(0, 80),
        summary: String(body.summary).slice(0, 400),
        createdAt: new Date().toISOString(),
      };
      serverAuditTrail.unshift(entry);
      if (serverAuditTrail.length > 200) serverAuditTrail.length = 200;
      return res.json({ logged: true, entry });
    } catch {
      return res.status(500).json({ logged: false, error: 'Unable to log activity.' });
    }
  });

  // ==========================================================================
  // ADVANCED 2026 ECOMMERCE API ENDPOINTS (Rate-limited & Server-side Secrets)
  // ==========================================================================
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  const checkRateLimit = (key: string, maxPerMin = 30): boolean => {
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (bucket.count >= maxPerMin) return false;
    bucket.count += 1;
    return true;
  };

  // #2 AI Shopping Assistant (Server-side Gemini API using gemini-helium)
  app.post('/api/ai/shopping-assistant', async (req: Request, res: Response) => {
    try {
      const ip = String(req.ip || req.socket.remoteAddress || 'anon');
      if (!checkRateLimit(`ai:${ip}`, 20)) {
        return res.status(429).json({ error: 'Too many assistant requests. Please wait a minute.' });
      }
      const body = (req.body ?? {}) as {
        message?: string;
        language?: string;
        products?: Product[];
        orders?: OrderReceipt[];
        currency?: SupportedCurrency;
        rates?: CurrencyRateConfig[];
      };
      const message = String(body.message ?? '').trim().slice(0, 800);
      if (!message) {
        return res.status(400).json({ error: 'Message is required.' });
      }
      const products = Array.isArray(body.products) ? body.products : [];
      const orders = Array.isArray(body.orders) ? body.orders : [];
      const currency: SupportedCurrency = body.currency ?? 'PKR';
      const rates = Array.isArray(body.rates) ? body.rates : DEFAULT_CURRENCY_RATES;
      const lang = body.language === 'ur' ? 'Urdu' : body.language === 'ar' ? 'Arabic' : 'English';

      // Match relevant catalog items for grounding & rich product cards
      const searchMatch = runSmartSearch(products, message, { sortBy: 'relevance' });
      const matchedProducts = (searchMatch.results.length > 0 ? searchMatch.results : products).slice(0, 4);

      const orderIdMatch = message.match(/KM[-\s]?\d{3,8}/i);
      const matchedOrder = orderIdMatch
        ? orders.find((o) => o.orderId.replace(/\s/g, '').toUpperCase() === orderIdMatch[0].replace(/\s/g, '').toUpperCase())
        : undefined;

      const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
      const keyReady = geminiKey.length > 15 && !geminiKey.includes('MY_GEMINI_API_KEY');

      if (keyReady) {
        try {
          const ai = new GoogleGenAI({ apiKey: geminiKey });
          const catalogContext = matchedProducts
            .map(
              (p) =>
                `- ${p.title} (${p.category}, ${formatCurrencyAmount(p.price, currency, rates)}, stock: ${
                  p.isUpcoming ? 'Upcoming' : p.stockCount ?? 'In Stock'
                }, SKU: ${p.sku || p.id})`
            )
            .join('\n');
          const orderContext = matchedOrder
            ? `\nMatching customer order: ${matchedOrder.orderId} — status: ${matchedOrder.status || 'Processing'}, total: Rs. ${matchedOrder.total}.`
            : '';

          const interaction = await ai.interactions.create({
            model: 'gemini-helium',
            store: false,
            system_instruction: `You are the helpful Karar Matab eCommerce Shopping Assistant. Reply concisely in ${lang}. Help with product search, comparisons, pricing, stock, shipping (free over Rs. 2,000 nationwide in Pakistan), order status, and FAQs using ONLY the catalog context provided. Never invent fake discounts or medical cures.`,
            input: `Catalog:\n${catalogContext}${orderContext}\n\nCustomer question: ${message}`,
          });
          const textOutput =
            typeof (interaction as unknown as { output_text?: string }).output_text === 'string'
              ? (interaction as unknown as { output_text: string }).output_text
              : Array.isArray((interaction as unknown as { outputs?: Array<{ text?: string }> }).outputs)
              ? (interaction as unknown as { outputs: Array<{ text?: string }> }).outputs
                  .map((o) => o.text || '')
                  .join('\n')
                  .trim()
              : '';
          if (textOutput) {
            return res.json({
              reply: textOutput,
              provider: 'gemini-helium',
              suggestedProducts: matchedProducts.map((p) => ({
                id: p.id,
                title: p.title,
                price: p.price,
                formattedPrice: formatCurrencyAmount(p.price, currency, rates),
                image: p.image,
                stock: p.isUpcoming ? 'Upcoming' : (p.stockCount ?? 20) > 0 ? 'In Stock' : 'Out of Stock',
              })),
              matchedOrder: matchedOrder
                ? { orderId: matchedOrder.orderId, status: matchedOrder.status || 'Processing', total: matchedOrder.total }
                : null,
            });
          }
        } catch (aiErr) {
          console.warn('Gemini assistant fallback triggered:', aiErr instanceof Error ? aiErr.message : aiErr);
        }
      }

      // Structured catalog-grounded fallback when GEMINI_API_KEY is not configured
      let fallbackReply = '';
      if (matchedOrder) {
        fallbackReply = `Order ${matchedOrder.orderId} is currently "${matchedOrder.status || 'Processing'}" with total payable Rs. ${Number(matchedOrder.total).toLocaleString()}.`;
      } else if (/ship|deliver|free/i.test(message)) {
        fallbackReply =
          'We offer Flat Rate, City-Based, Weight-Based, Local Pickup, and Free Shipping on eligible orders over Rs. 2,000 nationwide across Pakistan.';
      } else if (searchMatch.results.length > 0) {
        const list = matchedProducts
          .slice(0, 3)
          .map((p) => `${p.title} (${formatCurrencyAmount(p.price, currency, rates)})`)
          .join(', ');
        fallbackReply = `Here are the best matches from our catalog: ${list}. Ask me to compare any two products or share an order ID (like KM-5952) for status assistance.`;
      } else {
        fallbackReply =
          'I can help you find herbal remedies, check stock & prices, compare products, explain shipping rates, or check an order status. Try asking "best remedy for digestion" or sharing your order ID.';
      }

      return res.json({
        reply: fallbackReply,
        provider: 'catalog-assistant',
        aiConfigured: keyReady,
        suggestedProducts: matchedProducts.map((p) => ({
          id: p.id,
          title: p.title,
          price: p.price,
          formattedPrice: formatCurrencyAmount(p.price, currency, rates),
          image: p.image,
          stock: p.isUpcoming ? 'Upcoming' : (p.stockCount ?? 20) > 0 ? 'In Stock' : 'Out of Stock',
        })),
        matchedOrder: matchedOrder
          ? { orderId: matchedOrder.orderId, status: matchedOrder.status || 'Processing', total: matchedOrder.total }
          : null,
      });
    } catch {
      return res.status(500).json({ error: 'Unable to process assistant request.' });
    }
  });

  // #3 Smart Search API
  app.post('/api/search/smart', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        products?: Product[];
        query?: string;
        options?: SmartSearchOptions;
      };
      const products = Array.isArray(body.products) ? body.products : [];
      const result = runSmartSearch(products, String(body.query ?? ''), body.options ?? {});
      return res.json(result);
    } catch {
      return res.status(500).json({ error: 'Search failed.' });
    }
  });

  // #5 WhatsApp Order Notification (Meta Cloud API server-side)
  app.post('/api/whatsapp/send-notification', async (req: Request, res: Response) => {
    try {
      const ip = String(req.ip || req.socket.remoteAddress || 'anon');
      if (!checkRateLimit(`wa:${ip}`, 15)) {
        return res.status(429).json({ error: 'Rate limit exceeded for notifications.' });
      }
      const body = (req.body ?? {}) as {
        phone?: string;
        consent?: boolean;
        eventType?:
          | 'order_confirmed'
          | 'payment_confirmed'
          | 'processing'
          | 'shipped'
          | 'tracking_added'
          | 'out_for_delivery'
          | 'delivered'
          | 'cancelled';
        orderId?: string;
        customerName?: string;
        totalPkr?: number;
        trackingNumber?: string;
      };
      if (!body.consent) {
        return res.json({ status: 'skipped_no_consent', error: 'Customer has not opted in to WhatsApp updates.' });
      }
      const phoneCheck = normalizeWhatsAppPhone(String(body.phone ?? ''));
      if (!phoneCheck.valid) {
        return res.status(400).json({ status: 'failed', error: phoneCheck.error });
      }
      const template = buildWhatsAppTemplatePayload({
        eventType: body.eventType ?? 'order_confirmed',
        orderId: String(body.orderId ?? 'KM-ORDER'),
        customerName: String(body.customerName ?? 'Customer'),
        totalPkr: body.totalPkr,
        trackingNumber: body.trackingNumber,
      });
      const integrations = getOptionalIntegrationsStatus();
      const token = (process.env.WHATSAPP_CLOUD_TOKEN || '').trim();
      const phoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
      const version = (process.env.WHATSAPP_API_VERSION || 'v20.0').trim();

      if (!integrations.whatsapp || !token || !phoneId) {
        return res.status(503).json({
          status: 'unavailable',
          configured: false,
          phone: phoneCheck.normalized,
          templateName: template.templateName,
          messagePreview: template.bodyText,
          error: INTEGRATION_UNAVAILABLE_MESSAGE,
        });
      }

      const apiRes = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phoneCheck.normalized,
          type: 'template',
          template: {
            name: template.templateName,
            language: { code: 'en_US' },
          },
        }),
      });
      if (!apiRes.ok) {
        const errText = await apiRes.text();
        return res.status(502).json({
          status: 'failed',
          phone: phoneCheck.normalized,
          templateName: template.templateName,
          messagePreview: template.bodyText,
          error: `WhatsApp API error (${apiRes.status}): ${errText.slice(0, 200)}`,
        });
      }
      return res.json({
        status: 'sent',
        phone: phoneCheck.normalized,
        templateName: template.templateName,
        messagePreview: template.bodyText,
      });
    } catch {
      return res.status(500).json({ status: 'failed', error: 'Server error dispatching WhatsApp notification.' });
    }
  });

  // #6 Live Chat messages API (in-memory real-time backup with attachment validation)
  const serverChatMessages: Array<Record<string, unknown>> = [];
  app.get('/api/chat/messages', (req: Request, res: Response) => {
    const convId = String(req.query.conversationId ?? '').trim();
    const list = convId
      ? serverChatMessages.filter((m) => m.conversationId === convId)
      : serverChatMessages;
    return res.json({ messages: list });
  });
  app.post('/api/chat/messages', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      conversationId?: string;
      senderRole?: 'customer' | 'admin';
      senderName?: string;
      body?: string;
      attachmentName?: string;
      attachmentMime?: string;
      attachmentSizeBytes?: number;
    };
    if (!body.conversationId || !body.body) {
      return res.status(400).json({ error: 'conversationId and body are required.' });
    }
    if (body.attachmentMime) {
      const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
      if (!allowed.includes(body.attachmentMime)) {
        return res.status(400).json({ error: 'Unsupported attachment type. Only PNG, JPG, WEBP, and PDF allowed.' });
      }
      if ((body.attachmentSizeBytes ?? 0) > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'Attachment must be 2MB or smaller.' });
      }
    }
    const msg = {
      id: `srv-msg-${Date.now()}`,
      conversationId: String(body.conversationId),
      senderRole: body.senderRole === 'admin' ? 'admin' : 'customer',
      senderName: String(body.senderName ?? 'Customer').slice(0, 80),
      body: String(body.body).slice(0, 2000),
      attachmentName: body.attachmentName ? String(body.attachmentName).slice(0, 120) : undefined,
      createdAt: new Date().toISOString(),
    };
    serverChatMessages.push(msg);
    if (serverChatMessages.length > 500) serverChatMessages.shift();
    return res.json({ ok: true, message: msg });
  });

  // #7 Multi-Vendor order split & commission API
  app.post('/api/vendors/calculate-split', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      items?: CartItem[];
      productVendorMap?: Record<string, string>;
      vendors?: VendorRecord[];
      defaultCommissionRate?: number;
    };
    const split = calculateVendorOrderSplit(
      Array.isArray(body.items) ? body.items : [],
      body.productVendorMap ?? {},
      Array.isArray(body.vendors) ? body.vendors : [],
      Number(body.defaultCommissionRate ?? 12)
    );
    return res.json({ split });
  });

  // #8 Currency Quote API
  app.post('/api/currency/quote', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      amountPkr?: number;
      currency?: SupportedCurrency;
      rates?: CurrencyRateConfig[];
    };
    const currency: SupportedCurrency = body.currency ?? 'PKR';
    const rates = Array.isArray(body.rates) ? body.rates : DEFAULT_CURRENCY_RATES;
    const amountPkr = Math.max(0, Number(body.amountPkr ?? 0));
    return res.json({
      baseCurrency: 'PKR',
      amountPkr,
      currency,
      converted: convertFromPkr(amountPkr, currency, rates),
      formatted: formatCurrencyAmount(amountPkr, currency, rates),
    });
  });

  // #12 Membership discount evaluator
  app.post('/api/memberships/evaluate-discount', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      subtotalPkr?: number;
      tier?: MembershipPlan['tier'];
      plans?: MembershipPlan[];
    };
    return res.json(
      evaluateMembershipBenefit(
        Number(body.subtotalPkr ?? 0),
        body.tier ?? 'Free',
        Array.isArray(body.plans) ? body.plans : DEFAULT_MEMBERSHIP_PLANS
      )
    );
  });

  // #13 Atomic Inventory Transition (prevents overselling)
  app.post('/api/inventory/atomic-adjust', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      currentStock?: number;
      delta?: number;
      preventOversell?: boolean;
    };
    const result = computeAtomicStockTransition({
      currentStock: Number(body.currentStock ?? 0),
      delta: Number(body.delta ?? 0),
      preventOversell: body.preventOversell ?? true,
    });
    return res.status(result.allowed ? 200 : 409).json(result);
  });

  // #14 Product Personalization validation & surcharge API
  app.post('/api/personalization/validate', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      fields?: PersonalizationField[];
      values?: Record<string, string>;
    };
    const result = validatePersonalizationSubmission(
      Array.isArray(body.fields) ? body.fields : [],
      body.values ?? {}
    );
    return res.status(result.valid ? 200 : 422).json(result);
  });


  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.use(async (req: Request, res: Response, next) => {
      if (req.method !== 'GET' || req.originalUrl.startsWith('/api/')) {
        return next();
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const rawTemplate = fs.readFileSync(templatePath, 'utf-8');
        const htmlWithEnv = injectRuntimeEnvIntoHtml(rawTemplate);
        const transformed = await vite.transformIndexHtml(
          req.originalUrl,
          htmlWithEnv
        );
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  } else {
    app.use(express.static(distDir, { index: false }));

    app.use((req: Request, res: Response, next) => {
      if (req.method !== 'GET' || req.originalUrl.startsWith('/api/')) {
        return next();
      }
      try {
        const rawHtml = fs.readFileSync(distHtmlPath, 'utf-8');
        res
          .status(200)
          .set({
            'Content-Type': 'text/html',
            'Cache-Control': 'no-cache',
          })
          .end(injectRuntimeEnvIntoHtml(rawHtml));
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Karar Matab server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
