import { getSupabaseClient } from '../lib/supabase';
import type {
  CityShippingRate,
  DeliveryStatus,
  OrderReceipt,
  PickupLocation,
  ShipmentEvent,
  ShipmentRecord,
  ShippingConfig,
  ShippingMethodConfig,
  ShippingMethodType,
  ShippingZone,
  WeightShippingTier,
} from '../types';
import {
  calculateAvailableShippingOptions,
  createDefaultShippingConfig,
  generateTrackingNumber,
  normalizeDeliveryStatus,
} from './shippingMath';

export * from './shippingMath';

const SHIPPING_CONFIG_KEY = 'karar_shipping_config_v1';
const SHIPMENTS_STORAGE_KEY = 'karar_shipments_v1';

export function loadShippingConfig(): ShippingConfig {
  try {
    const raw = window.localStorage.getItem(SHIPPING_CONFIG_KEY);
    if (!raw) return createDefaultShippingConfig();
    const parsed = JSON.parse(raw) as Partial<ShippingConfig>;
    const defaults = createDefaultShippingConfig();
    return {
      methods:
        Array.isArray(parsed.methods) && parsed.methods.length > 0
          ? parsed.methods
          : defaults.methods,
      zones:
        Array.isArray(parsed.zones) && parsed.zones.length > 0
          ? parsed.zones
          : defaults.zones,
      cityRates: Array.isArray(parsed.cityRates)
        ? parsed.cityRates
        : defaults.cityRates,
      weightTiers: Array.isArray(parsed.weightTiers)
        ? parsed.weightTiers
        : defaults.weightTiers,
      pickupLocations: Array.isArray(parsed.pickupLocations)
        ? parsed.pickupLocations
        : defaults.pickupLocations,
      extraKgRate:
        typeof parsed.extraKgRate === 'number' && parsed.extraKgRate >= 0
          ? parsed.extraKgRate
          : defaults.extraKgRate,
      defaultItemWeightGrams:
        typeof parsed.defaultItemWeightGrams === 'number' &&
        parsed.defaultItemWeightGrams > 0
          ? parsed.defaultItemWeightGrams
          : defaults.defaultItemWeightGrams,
      updatedAt: parsed.updatedAt || defaults.updatedAt,
    };
  } catch {
    return createDefaultShippingConfig();
  }
}

export function saveShippingConfig(config: ShippingConfig): ShippingConfig {
  const updated: ShippingConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(SHIPPING_CONFIG_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('karar:shipping-config-updated'));
  } catch {
    // ignore quota errors
  }
  void syncShippingConfigToSupabase(updated);
  return updated;
}

export async function syncShippingConfigToSupabase(
  config: ShippingConfig
): Promise<{ synced: boolean; error: string | null }> {
  const client = await getSupabaseClient();
  if (!client) return { synced: false, error: null };

  try {
    await Promise.allSettled([
      client.from('shipping_methods').upsert(
        config.methods.map((m) => ({
          id: m.id,
          name: m.name,
          description: m.description,
          enabled: m.enabled,
          flat_rate_fee: m.flatRateFee,
          free_shipping_min_order: m.freeShippingMinOrder,
          estimated_days_min: m.estimatedDaysMin,
          estimated_days_max: m.estimatedDaysMax,
          extra_kg_rate: config.extraKgRate,
          sort_order: m.sortOrder,
          updated_at: config.updatedAt,
        })),
        { onConflict: 'id' }
      ),
      client.from('city_shipping_rates').upsert(
        config.cityRates.map((r) => ({
          id: r.id,
          city: r.city,
          province: r.province,
          country: r.country,
          rate: r.rate,
          estimated_days_min: r.estimatedDaysMin,
          estimated_days_max: r.estimatedDaysMax,
          active: r.active,
          updated_at: config.updatedAt,
        })),
        { onConflict: 'id' }
      ),
      client.from('weight_shipping_rates').upsert(
        config.weightTiers.map((t) => ({
          id: t.id,
          label: t.label,
          zone_name: t.zoneId ?? null,
          min_weight_grams: t.minWeightGrams,
          max_weight_grams: t.maxWeightGrams,
          rate: t.rate,
          active: t.active,
          updated_at: config.updatedAt,
        })),
        { onConflict: 'id' }
      ),
      client.from('pickup_locations').upsert(
        config.pickupLocations.map((p) => ({
          id: p.id,
          name: p.name,
          city: p.city,
          province: p.province,
          country: p.country,
          address: p.address,
          phone: p.phone,
          hours: p.hours,
          active: p.active,
          updated_at: config.updatedAt,
        })),
        { onConflict: 'id' }
      ),
    ]);
    return { synced: true, error: null };
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : 'Supabase sync skipped',
    };
  }
}

export async function fetchShippingConfigFromSupabase(): Promise<ShippingConfig> {
  const local = loadShippingConfig();
  const client = await getSupabaseClient();
  if (!client) return local;

  try {
    const [methodsRes, cityRes, weightRes, pickupRes] = await Promise.all([
      client.from('shipping_methods').select('*').order('sort_order'),
      client.from('city_shipping_rates').select('*'),
      client.from('weight_shipping_rates').select('*'),
      client.from('pickup_locations').select('*'),
    ]);

    const next: ShippingConfig = { ...local };
    if (Array.isArray(methodsRes.data) && methodsRes.data.length > 0) {
      next.methods = methodsRes.data.map((m) => ({
        id: m.id as ShippingMethodType,
        name: String(m.name),
        description: String(m.description ?? ''),
        enabled: Boolean(m.enabled),
        flatRateFee: Number(m.flat_rate_fee ?? 0),
        freeShippingMinOrder: Number(m.free_shipping_min_order ?? 2000),
        estimatedDaysMin: Number(m.estimated_days_min ?? 2),
        estimatedDaysMax: Number(m.estimated_days_max ?? 5),
        sortOrder: Number(m.sort_order ?? 1),
      }));
    }
    if (Array.isArray(cityRes.data) && cityRes.data.length > 0) {
      next.cityRates = cityRes.data.map((r) => ({
        id: String(r.id),
        city: String(r.city),
        province: String(r.province ?? 'Punjab'),
        country: String(r.country ?? 'Pakistan'),
        rate: Number(r.rate ?? 200),
        estimatedDaysMin: Number(r.estimated_days_min ?? 1),
        estimatedDaysMax: Number(r.estimated_days_max ?? 4),
        active: Boolean(r.active),
      }));
    }
    if (Array.isArray(weightRes.data) && weightRes.data.length > 0) {
      next.weightTiers = weightRes.data.map((t) => ({
        id: String(t.id),
        label: String(t.label),
        minWeightGrams: Number(t.min_weight_grams ?? 0),
        maxWeightGrams: Number(t.max_weight_grams ?? 500),
        rate: Number(t.rate ?? 160),
        zoneId: t.zone_name ? String(t.zone_name) : undefined,
        active: Boolean(t.active),
      }));
    }
    if (Array.isArray(pickupRes.data) && pickupRes.data.length > 0) {
      next.pickupLocations = pickupRes.data.map((p) => ({
        id: String(p.id),
        name: String(p.name),
        city: String(p.city),
        province: String(p.province),
        country: String(p.country ?? 'Pakistan'),
        address: String(p.address),
        phone: String(p.phone),
        hours: String(p.hours ?? ''),
        active: Boolean(p.active),
      }));
    }
    return next;
  } catch {
    return local;
  }
}

export async function validateShippingQuoteOnServer(input: {
  country: string;
  province: string;
  city: string;
  methodType: ShippingMethodType;
  subtotalAfterDiscount: number;
  totalWeightGrams: number;
  config: ShippingConfig;
}): Promise<{
  verified: boolean;
  source: 'server' | 'supabase_rpc' | 'local_engine';
  cost: number;
  estimatedDeliveryDate: string;
  estimatedDaysLabel: string;
  matchedZoneName: string;
  methodName: string;
  error?: string;
}> {
  const localCalc = calculateAvailableShippingOptions({
    country: input.country,
    province: input.province,
    city: input.city,
    subtotalAfterDiscount: input.subtotalAfterDiscount,
    totalWeightGrams: input.totalWeightGrams,
    config: input.config,
  });

  const localOption = localCalc.options.find(
    (o) => o.methodType === input.methodType && o.eligible
  );
  if (!localOption) {
    return {
      verified: false,
      source: 'local_engine',
      cost: 0,
      estimatedDeliveryDate: '',
      estimatedDaysLabel: '',
      matchedZoneName: localCalc.matchedZone?.name ?? '',
      methodName: input.methodType,
      error: 'Selected shipping method is not eligible for your location or subtotal.',
    };
  }

  // 1. Validate against Express server route if reachable
  try {
    const resp = await fetch('/api/shipping/validate-quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        country: input.country,
        province: input.province,
        city: input.city,
        methodType: input.methodType,
        subtotalAfterDiscount: input.subtotalAfterDiscount,
        totalWeightGrams: input.totalWeightGrams,
        config: input.config,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as {
        verified?: boolean;
        cost?: number;
        estimatedDeliveryDate?: string;
        estimatedDaysLabel?: string;
        matchedZoneName?: string;
        methodName?: string;
        error?: string;
      };
      if (data.verified) {
        return {
          verified: true,
          source: 'server',
          cost: Number(data.cost ?? localOption.cost),
          estimatedDeliveryDate:
            data.estimatedDeliveryDate || localOption.estimatedDeliveryDate,
          estimatedDaysLabel:
            data.estimatedDaysLabel || localOption.estimatedDaysLabel,
          matchedZoneName: data.matchedZoneName || localOption.matchedZoneName,
          methodName: data.methodName || localOption.name,
        };
      }
      if (data.error) {
        return {
          verified: false,
          source: 'server',
          cost: 0,
          estimatedDeliveryDate: '',
          estimatedDaysLabel: '',
          matchedZoneName: localOption.matchedZoneName,
          methodName: localOption.name,
          error: data.error,
        };
      }
    }
  } catch {
    // Fallback to Supabase RPC / local shared calculation engine
  }

  // 2. Fallback: Try Supabase RPC if configured & migrated
  const client = await getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.rpc('calculate_shipping_quote', {
        p_country: input.country,
        p_province: input.province,
        p_city: input.city,
        p_method_type: input.methodType,
        p_subtotal_after_discount: Math.round(input.subtotalAfterDiscount),
        p_total_weight_grams: Math.round(input.totalWeightGrams),
      });
      if (!error && data && typeof data === 'object' && data.eligible) {
        return {
          verified: true,
          source: 'supabase_rpc',
          cost: Number(data.cost ?? localOption.cost),
          estimatedDeliveryDate: localOption.estimatedDeliveryDate,
          estimatedDaysLabel: localOption.estimatedDaysLabel,
          matchedZoneName: localOption.matchedZoneName,
          methodName: localOption.name,
        };
      }
    } catch {
      // ignore if RPC not migrated yet
    }
  }

  return {
    verified: true,
    source: 'local_engine',
    cost: localOption.cost,
    estimatedDeliveryDate: localOption.estimatedDeliveryDate,
    estimatedDaysLabel: localOption.estimatedDaysLabel,
    matchedZoneName: localOption.matchedZoneName,
    methodName: localOption.name,
  };
}

// ---------------------------------------------------------------------------
// Shipments CRUD & Tracking Events
// ---------------------------------------------------------------------------
export function loadShipments(): ShipmentRecord[] {
  try {
    const raw = window.localStorage.getItem(SHIPMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShipmentRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveShipments(shipments: ShipmentRecord[]): void {
  try {
    window.localStorage.setItem(SHIPMENTS_STORAGE_KEY, JSON.stringify(shipments));
    window.dispatchEvent(new CustomEvent('karar:shipments-updated'));
  } catch {
    // ignore
  }
}

export function upsertShipmentForOrder(order: OrderReceipt): ShipmentRecord {
  const existingList = loadShipments();
  const idx = existingList.findIndex(
    (s) => s.orderId.toUpperCase() === order.orderId.toUpperCase()
  );
  const now = new Date().toISOString();
  const normalizedStatus = normalizeDeliveryStatus(order.status);

  if (idx >= 0) {
    const current = existingList[idx];
    const updated: ShipmentRecord = {
      ...current,
      trackingNumber: order.trackingNumber || current.trackingNumber,
      courierName: order.courierName || current.courierName,
      deliveryStatus: normalizedStatus,
      estimatedDeliveryDate:
        order.estimatedDeliveryDate || current.estimatedDeliveryDate,
      updatedAt: now,
    };
    existingList[idx] = updated;
    saveShipments(existingList);
    return updated;
  }

  const methodType: ShippingMethodType =
    order.shippingMethodType || (order.deliveryFee === 0 ? 'free_shipping' : 'city_based');
  const methodName =
    order.shippingMethodName ||
    (methodType === 'free_shipping'
      ? 'Free Shipping'
      : methodType === 'local_pickup'
      ? 'Local Pickup (Dawakhana)'
      : 'City-Based Delivery');

  const initialEvents: ShipmentEvent[] =
    order.shipmentEvents && order.shipmentEvents.length > 0
      ? order.shipmentEvents
      : [
          {
            id: `evt-${order.orderId}-1`,
            status: 'Order Confirmed',
            location:
              order.pickupLocationName || 'Karar Matab Central Hub, Lahore',
            description:
              methodType === 'local_pickup'
                ? 'Order confirmed and queued for branch pickup preparation.'
                : 'Order confirmed and received by our Dawakhana dispatch desk.',
            timestamp: now,
            source: 'system',
          },
        ];

  const created: ShipmentRecord = {
    id: `shp-${order.orderId}`,
    orderId: order.orderId,
    trackingNumber: order.trackingNumber || generateTrackingNumber(order.orderId),
    courierName:
      order.courierName ||
      (methodType === 'local_pickup'
        ? 'Branch Pickup Counter'
        : 'Karar Express / Pending'),
    shippingMethodType: methodType,
    shippingMethodName: methodName,
    shippingZoneName: order.shippingZoneName || 'Pakistan Nationwide Zone',
    pickupLocationId: order.pickupLocationId,
    pickupLocationName: order.pickupLocationName,
    deliveryStatus: normalizedStatus,
    shippingCost: order.deliveryFee,
    totalWeightGrams: order.totalWeightGrams ?? 250,
    estimatedDeliveryDate: order.estimatedDeliveryDate || '2–4 business days',
    country: order.country || 'Pakistan',
    province: order.province || '',
    city: order.city,
    address: order.address,
    recipientName: order.customerName,
    recipientPhone: order.phone,
    recipientEmail: order.customerEmail,
    events: initialEvents,
    createdAt: now,
    updatedAt: now,
  };

  saveShipments([created, ...existingList]);
  void syncShipmentToSupabase(created);
  return created;
}

export function updateShipmentTracking(params: {
  orderId: string;
  trackingNumber: string;
  courierName: string;
  deliveryStatus: DeliveryStatus;
  estimatedDeliveryDate: string;
  eventLocation?: string;
  eventDescription?: string;
  source?: 'admin' | 'courier_api';
  fallbackOrder?: OrderReceipt;
}): ShipmentRecord {
  const existingList = loadShipments();
  let idx = existingList.findIndex(
    (s) => s.orderId.toUpperCase() === params.orderId.toUpperCase()
  );
  if (idx === -1 && params.fallbackOrder) {
    upsertShipmentForOrder(params.fallbackOrder);
    return updateShipmentTracking({ ...params, fallbackOrder: undefined });
  }
  const now = new Date().toISOString();
  const base =
    idx >= 0
      ? existingList[idx]
      : ({
          id: `shp-${params.orderId}`,
          orderId: params.orderId,
          trackingNumber: params.trackingNumber,
          courierName: params.courierName,
          shippingMethodType: 'city_based',
          shippingMethodName: 'City-Based Delivery',
          shippingZoneName: 'Pakistan Nationwide Zone',
          deliveryStatus: params.deliveryStatus,
          shippingCost: 0,
          totalWeightGrams: 250,
          estimatedDeliveryDate: params.estimatedDeliveryDate,
          country: 'Pakistan',
          province: '',
          city: '',
          address: '',
          recipientName: '',
          recipientPhone: '',
          events: [],
          createdAt: now,
          updatedAt: now,
        } as ShipmentRecord);

  const shouldAppendEvent =
    Boolean(params.eventDescription?.trim()) ||
    base.deliveryStatus !== params.deliveryStatus ||
    base.trackingNumber !== params.trackingNumber;

  const newEvent: ShipmentEvent | null = shouldAppendEvent
    ? {
        id: `evt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        status: params.deliveryStatus,
        location: params.eventLocation?.trim() || base.city || 'Lahore Hub',
        description:
          params.eventDescription?.trim() ||
          `Status updated to ${params.deliveryStatus}${
            params.trackingNumber ? ` (Tracking: ${params.trackingNumber})` : ''
          }.`,
        timestamp: now,
        source: params.source || 'admin',
      }
    : null;

  const updated: ShipmentRecord = {
    ...base,
    trackingNumber: params.trackingNumber.trim() || base.trackingNumber,
    courierName: params.courierName.trim() || base.courierName,
    deliveryStatus: params.deliveryStatus,
    estimatedDeliveryDate:
      params.estimatedDeliveryDate.trim() || base.estimatedDeliveryDate,
    events: newEvent ? [newEvent, ...base.events] : base.events,
    updatedAt: now,
  };

  if (idx >= 0) {
    existingList[idx] = updated;
    saveShipments(existingList);
  } else {
    saveShipments([updated, ...existingList]);
  }
  void syncShipmentToSupabase(updated, newEvent ?? undefined);
  return updated;
}

export async function syncShipmentToSupabase(
  shipment: ShipmentRecord,
  newEvent?: ShipmentEvent
): Promise<void> {
  const client = await getSupabaseClient();
  if (!client) return;
  try {
    await client.from('shipments').upsert(
      {
        id: shipment.id,
        order_code: shipment.orderId,
        tracking_number: shipment.trackingNumber,
        courier_name: shipment.courierName,
        shipping_method_type: shipment.shippingMethodType,
        shipping_method_name: shipment.shippingMethodName,
        shipping_zone_name: shipment.shippingZoneName,
        pickup_location_id: shipment.pickupLocationId ?? null,
        pickup_location_name: shipment.pickupLocationName ?? null,
        delivery_status: shipment.deliveryStatus,
        shipping_cost: Math.round(shipment.shippingCost),
        total_weight_grams: Math.round(shipment.totalWeightGrams),
        estimated_delivery_date: shipment.estimatedDeliveryDate,
        country: shipment.country,
        province: shipment.province,
        city: shipment.city,
        address: shipment.address,
        recipient_name: shipment.recipientName,
        recipient_phone: shipment.recipientPhone,
        recipient_email: shipment.recipientEmail ?? null,
        updated_at: shipment.updatedAt,
      },
      { onConflict: 'order_code' }
    );
    await client
      .from('orders')
      .update({
        status: shipment.deliveryStatus,
        tracking_number: shipment.trackingNumber,
        courier_name: shipment.courierName,
        estimated_delivery_date: shipment.estimatedDeliveryDate,
      })
      .eq('order_code', shipment.orderId);
    if (newEvent) {
      await client.from('shipment_events').insert({
        id: newEvent.id,
        shipment_id: shipment.id,
        status: newEvent.status,
        location: newEvent.location,
        description: newEvent.description,
        source: newEvent.source ?? 'admin',
        event_timestamp: newEvent.timestamp,
      });
    }
  } catch {
    // ignore if shipping tables are not yet migrated
  }
}

export function findShipmentForOrderOrTracking(
  query: string
): ShipmentRecord | null {
  const clean = query.trim().replace(/^#/, '').toUpperCase();
  if (!clean) return null;
  const list = loadShipments();
  return (
    list.find(
      (s) =>
        s.orderId.trim().replace(/^#/, '').toUpperCase() === clean ||
        s.trackingNumber.trim().toUpperCase() === clean
    ) ?? null
  );
}

// Re-export convenient CRUD helpers for clarity
export function updateMethodInConfig(
  config: ShippingConfig,
  methodId: ShippingMethodType,
  patch: Partial<ShippingMethodConfig>
): ShippingConfig {
  return {
    ...config,
    methods: config.methods.map((m) =>
      m.id === methodId ? { ...m, ...patch } : m
    ),
  };
}

export function upsertZoneInConfig(
  config: ShippingConfig,
  zone: ShippingZone
): ShippingConfig {
  const exists = config.zones.some((z) => z.id === zone.id);
  return {
    ...config,
    zones: exists
      ? config.zones.map((z) => (z.id === zone.id ? zone : z))
      : [zone, ...config.zones],
  };
}

export function deleteZoneFromConfig(
  config: ShippingConfig,
  zoneId: string
): ShippingConfig {
  return {
    ...config,
    zones: config.zones.filter((z) => z.id !== zoneId),
  };
}

export function upsertCityRateInConfig(
  config: ShippingConfig,
  rate: CityShippingRate
): ShippingConfig {
  const exists = config.cityRates.some((r) => r.id === rate.id);
  return {
    ...config,
    cityRates: exists
      ? config.cityRates.map((r) => (r.id === rate.id ? rate : r))
      : [rate, ...config.cityRates],
  };
}

export function deleteCityRateFromConfig(
  config: ShippingConfig,
  id: string
): ShippingConfig {
  return {
    ...config,
    cityRates: config.cityRates.filter((r) => r.id !== id),
  };
}

export function upsertWeightTierInConfig(
  config: ShippingConfig,
  tier: WeightShippingTier
): ShippingConfig {
  const exists = config.weightTiers.some((t) => t.id === tier.id);
  return {
    ...config,
    weightTiers: exists
      ? config.weightTiers.map((t) => (t.id === tier.id ? tier : t))
      : [...config.weightTiers, tier],
  };
}

export function deleteWeightTierFromConfig(
  config: ShippingConfig,
  id: string
): ShippingConfig {
  return {
    ...config,
    weightTiers: config.weightTiers.filter((t) => t.id !== id),
  };
}

export function upsertPickupInConfig(
  config: ShippingConfig,
  loc: PickupLocation
): ShippingConfig {
  const exists = config.pickupLocations.some((p) => p.id === loc.id);
  return {
    ...config,
    pickupLocations: exists
      ? config.pickupLocations.map((p) => (p.id === loc.id ? loc : p))
      : [...config.pickupLocations, loc],
  };
}

export function deletePickupFromConfig(
  config: ShippingConfig,
  id: string
): ShippingConfig {
  return {
    ...config,
    pickupLocations: config.pickupLocations.filter((p) => p.id !== id),
  };
}
