import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Globe,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  COUNTRIES_AND_PROVINCES,
  DEFAULT_COURIERS,
  deleteCityRateFromConfig,
  deletePickupFromConfig,
  deleteWeightTierFromConfig,
  deleteZoneFromConfig,
  fetchShippingConfigFromSupabase,
  formatWeight,
  loadShipments,
  loadShippingConfig,
  normalizeDeliveryStatus,
  saveShippingConfig,
  updateMethodInConfig,
  updateShipmentTracking,
  upsertCityRateInConfig,
  upsertPickupInConfig,
  upsertShipmentForOrder,
  upsertWeightTierInConfig,
  upsertZoneInConfig,
} from '../services/shippingService';
import type {
  CityShippingRate,
  DeliveryStatus,
  OrderReceipt,
  PickupLocation,
  ShipmentRecord,
  ShippingConfig,
  ShippingMethodType,
  ShippingZone,
  WeightShippingTier,
} from '../types';

interface AdminShippingManagerProps {
  orders: OrderReceipt[];
  onUpdateOrderStatus?: (orderId: string, status: string) => void;
  onOrderTrackingUpdated?: (
    orderId: string,
    patch: {
      status: string;
      trackingNumber?: string;
      courierName?: string;
      estimatedDeliveryDate?: string;
    }
  ) => void;
}

type ShippingTab =
  | 'overview'
  | 'zones'
  | 'methods'
  | 'pickups'
  | 'shipments';

const ALL_METHOD_TYPES: { id: ShippingMethodType; label: string }[] = [
  { id: 'free_shipping', label: 'Free Shipping' },
  { id: 'flat_rate', label: 'Flat Rate' },
  { id: 'city_based', label: 'City-Based' },
  { id: 'weight_based', label: 'Weight-Based' },
  { id: 'local_pickup', label: 'Local Pickup' },
];

const DELIVERY_STATUS_OPTIONS: DeliveryStatus[] = [
  'Order Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

function statusBadgeClass(status: DeliveryStatus): string {
  switch (status) {
    case 'Delivered':
      return 'bg-[#054223] text-white';
    case 'Out for Delivery':
      return 'bg-[#149e49] text-white';
    case 'Shipped':
      return 'bg-[#1d6f42] text-white';
    case 'Processing':
      return 'bg-[#f6c431] text-[#101f16]';
    case 'Cancelled':
      return 'bg-[#ba1a1a] text-white';
    default:
      return 'bg-[#e3f4ec] text-[#054223]';
  }
}

export const AdminShippingManager: React.FC<AdminShippingManagerProps> = ({
  orders,
  onUpdateOrderStatus,
  onOrderTrackingUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<ShippingTab>('overview');
  const [config, setConfig] = useState<ShippingConfig>(() => loadShippingConfig());
  const [shipments, setShipments] = useState<ShipmentRecord[]>(() => loadShipments());
  const [toast, setToast] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Confirm delete dialog
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Zone form state
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneName, setZoneName] = useState('');
  const [zoneCountries, setZoneCountries] = useState('Pakistan');
  const [zoneProvinces, setZoneProvinces] = useState('*');
  const [zoneCities, setZoneCities] = useState('');
  const [zonePriority, setZonePriority] = useState('60');
  const [zoneMinDays, setZoneMinDays] = useState('2');
  const [zoneMaxDays, setZoneMaxDays] = useState('4');
  const [zoneMethods, setZoneMethods] = useState<ShippingMethodType[]>([
    'free_shipping',
    'flat_rate',
    'city_based',
    'weight_based',
  ]);
  const [zoneError, setZoneError] = useState<string | null>(null);

  // City Rate form state
  const [citySearch, setCitySearch] = useState('');
  const [editingCityRateId, setEditingCityRateId] = useState<string | null>(null);
  const [cityName, setCityName] = useState('');
  const [cityProvince, setCityProvince] = useState('Punjab');
  const [cityCountry, setCityCountry] = useState('Pakistan');
  const [cityRateVal, setCityRateVal] = useState('200');
  const [cityMinDays, setCityMinDays] = useState('1');
  const [cityMaxDays, setCityMaxDays] = useState('3');

  // Weight Tier form state
  const [editingWeightId, setEditingWeightId] = useState<string | null>(null);
  const [wtLabel, setWtLabel] = useState('');
  const [wtMin, setWtMin] = useState('0');
  const [wtMax, setWtMax] = useState('500');
  const [wtRate, setWtRate] = useState('160');
  const [wtZoneId, setWtZoneId] = useState('');

  // Pickup location form state
  const [editingPickupId, setEditingPickupId] = useState<string | null>(null);
  const [pkName, setPkName] = useState('');
  const [pkCity, setPkCity] = useState('Lahore');
  const [pkProvince, setPkProvince] = useState('Punjab');
  const [pkCountry, setPkCountry] = useState('Pakistan');
  const [pkAddress, setPkAddress] = useState('');
  const [pkPhone, setPkPhone] = useState('');
  const [pkHours, setPkHours] = useState('Mon–Sat, 9:30 AM – 8:30 PM');

  // Shipments & Tracking state
  const [shipmentSearch, setShipmentSearch] = useState('');
  const [shipmentStatusFilter, setShipmentStatusFilter] = useState<string>('All');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [trkNumber, setTrkNumber] = useState('');
  const [trkCourier, setTrkCourier] = useState<string>(DEFAULT_COURIERS[0]);
  const [trkStatus, setTrkStatus] = useState<DeliveryStatus>('Order Confirmed');
  const [trkEstDate, setTrkEstDate] = useState('');
  const [trkLocation, setTrkLocation] = useState('');
  const [trkDescription, setTrkDescription] = useState('');
  const [courierApiNote, setCourierApiNote] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    void fetchShippingConfigFromSupabase()
      .then((remote) => {
        if (!cancelled) setConfig(remote);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    const onUpdated = () => setShipments(loadShipments());
    window.addEventListener('karar:shipments-updated', onUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('karar:shipments-updated', onUpdated);
    };
  }, []);

  const persistConfig = (next: ShippingConfig, message: string) => {
    const saved = saveShippingConfig(next);
    setConfig(saved);
    notify(message);
  };

  // Merge orders with shipment records so every order appears in Shipments tab
  const mergedShipments = useMemo(() => {
    const byOrder = new Map<string, ShipmentRecord>();
    shipments.forEach((s) => byOrder.set(s.orderId.toUpperCase(), s));

    const combined: {
      orderId: string;
      trackingNumber: string;
      courierName: string;
      customerName: string;
      phone: string;
      email: string;
      city: string;
      country: string;
      shippingMethodName: string;
      shippingCost: number;
      totalWeightGrams: number;
      estimatedDeliveryDate: string;
      deliveryStatus: DeliveryStatus;
      orderTotal: number;
      eventsCount: number;
      shipment?: ShipmentRecord;
      order?: OrderReceipt;
      createdAt: string;
    }[] = [];

    orders.forEach((order) => {
      const sh = byOrder.get(order.orderId.toUpperCase());
      byOrder.delete(order.orderId.toUpperCase());
      combined.push({
        orderId: order.orderId,
        trackingNumber: sh?.trackingNumber || order.trackingNumber || 'Not Assigned',
        courierName: sh?.courierName || order.courierName || 'Pending Assignment',
        customerName: order.customerName,
        phone: order.phone,
        email: order.customerEmail || '',
        city: order.city,
        country: order.country || 'Pakistan',
        shippingMethodName:
          sh?.shippingMethodName || order.shippingMethodName || 'City-Based Delivery',
        shippingCost: sh?.shippingCost ?? order.deliveryFee,
        totalWeightGrams: sh?.totalWeightGrams ?? order.totalWeightGrams ?? 250,
        estimatedDeliveryDate:
          sh?.estimatedDeliveryDate || order.estimatedDeliveryDate || '2–4 business days',
        deliveryStatus: sh
          ? sh.deliveryStatus
          : normalizeDeliveryStatus(order.status),
        orderTotal: order.total,
        eventsCount: sh?.events.length ?? order.shipmentEvents?.length ?? 0,
        shipment: sh,
        order,
        createdAt: order.createdAt || sh?.createdAt || '',
      });
    });

    // Include any standalone shipment records
    byOrder.forEach((sh) => {
      combined.push({
        orderId: sh.orderId,
        trackingNumber: sh.trackingNumber,
        courierName: sh.courierName,
        customerName: sh.recipientName,
        phone: sh.recipientPhone,
        email: sh.recipientEmail || '',
        city: sh.city,
        country: sh.country,
        shippingMethodName: sh.shippingMethodName,
        shippingCost: sh.shippingCost,
        totalWeightGrams: sh.totalWeightGrams,
        estimatedDeliveryDate: sh.estimatedDeliveryDate,
        deliveryStatus: sh.deliveryStatus,
        orderTotal: sh.shippingCost,
        eventsCount: sh.events.length,
        shipment: sh,
        createdAt: sh.createdAt,
      });
    });

    return combined;
  }, [orders, shipments]);

  const filteredShipments = useMemo(() => {
    const q = shipmentSearch.trim().toLowerCase();
    return mergedShipments.filter((row) => {
      const statusOk =
        shipmentStatusFilter === 'All' ||
        row.deliveryStatus === shipmentStatusFilter;
      if (!statusOk) return false;
      if (!q) return true;
      return (
        row.orderId.toLowerCase().includes(q) ||
        row.trackingNumber.toLowerCase().includes(q) ||
        row.customerName.toLowerCase().includes(q) ||
        row.phone.toLowerCase().includes(q) ||
        row.city.toLowerCase().includes(q)
      );
    });
  }, [mergedShipments, shipmentSearch, shipmentStatusFilter]);

  const filteredCityRates = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return config.cityRates;
    return config.cityRates.filter(
      (r) =>
        r.city.toLowerCase().includes(q) ||
        r.province.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q)
    );
  }, [config.cityRates, citySearch]);

  // Overview KPIs
  const kpis = useMemo(() => {
    const activeZones = config.zones.filter((z) => z.active).length;
    const enabledMethods = config.methods.filter((m) => m.enabled).length;
    const activePickups = config.pickupLocations.filter((p) => p.active).length;
    const totalShipments = mergedShipments.length;
    const inTransit = mergedShipments.filter(
      (s) =>
        s.deliveryStatus === 'Shipped' ||
        s.deliveryStatus === 'Out for Delivery'
    ).length;
    const delivered = mergedShipments.filter(
      (s) => s.deliveryStatus === 'Delivered'
    ).length;
    return {
      activeZones,
      enabledMethods,
      activePickups,
      totalShipments,
      inTransit,
      delivered,
    };
  }, [config, mergedShipments]);

  // Zone CRUD handlers
  const resetZoneForm = () => {
    setEditingZoneId(null);
    setZoneName('');
    setZoneCountries('Pakistan');
    setZoneProvinces('*');
    setZoneCities('');
    setZonePriority('60');
    setZoneMinDays('2');
    setZoneMaxDays('4');
    setZoneMethods(['free_shipping', 'flat_rate', 'city_based', 'weight_based']);
    setZoneError(null);
  };

  const handleSaveZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim()) {
      setZoneError('Zone name is required.');
      return;
    }
    if (zoneMethods.length === 0) {
      setZoneError('Select at least one shipping method for this zone.');
      return;
    }
    const minD = Math.max(0, Number(zoneMinDays) || 0);
    const maxD = Math.max(minD, Number(zoneMaxDays) || minD);
    const now = new Date().toISOString();
    const record: ShippingZone = {
      id: editingZoneId || `zone-${Date.now()}`,
      name: zoneName.trim(),
      countries: zoneCountries
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      provinces:
        zoneProvinces
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean).length > 0
          ? zoneProvinces
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : ['*'],
      cities:
        zoneCities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean).length > 0
          ? zoneCities
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : ['*'],
      allowedMethods: zoneMethods,
      estimatedDaysMin: minD,
      estimatedDaysMax: maxD,
      priority: Number(zonePriority) || 50,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    persistConfig(
      upsertZoneInConfig(config, record),
      editingZoneId ? 'Shipping zone updated.' : 'Shipping zone added.'
    );
    resetZoneForm();
  };

  // City Rate CRUD
  const handleSaveCityRate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityName.trim()) return;
    const minD = Math.max(0, Number(cityMinDays) || 1);
    const maxD = Math.max(minD, Number(cityMaxDays) || minD);
    const rate: CityShippingRate = {
      id: editingCityRateId || `rate-${Date.now()}`,
      city: cityName.trim(),
      province: cityProvince.trim() || 'Punjab',
      country: cityCountry.trim() || 'Pakistan',
      rate: Math.max(0, Number(cityRateVal) || 0),
      estimatedDaysMin: minD,
      estimatedDaysMax: maxD,
      active: true,
    };
    persistConfig(
      upsertCityRateInConfig(config, rate),
      editingCityRateId ? `Updated rate for ${rate.city}.` : `Added rate for ${rate.city}.`
    );
    setEditingCityRateId(null);
    setCityName('');
    setCityRateVal('200');
  };

  // Weight Tier CRUD
  const handleSaveWeightTier = (e: React.FormEvent) => {
    e.preventDefault();
    const minW = Math.max(0, Number(wtMin) || 0);
    const maxW = Math.max(minW + 1, Number(wtMax) || minW + 500);
    const tier: WeightShippingTier = {
      id: editingWeightId || `wt-${Date.now()}`,
      label: wtLabel.trim() || `${formatWeight(minW)} – ${formatWeight(maxW)}`,
      minWeightGrams: minW,
      maxWeightGrams: maxW,
      rate: Math.max(0, Number(wtRate) || 0),
      zoneId: wtZoneId || undefined,
      active: true,
    };
    persistConfig(
      upsertWeightTierInConfig(config, tier),
      editingWeightId ? 'Weight tier updated.' : 'Weight tier added.'
    );
    setEditingWeightId(null);
    setWtLabel('');
    setWtMin('0');
    setWtMax('500');
    setWtRate('160');
    setWtZoneId('');
  };

  // Pickup Location CRUD
  const handleSavePickup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkName.trim() || !pkAddress.trim() || !pkPhone.trim()) return;
    const loc: PickupLocation = {
      id: editingPickupId || `pickup-${Date.now()}`,
      name: pkName.trim(),
      city: pkCity.trim() || 'Lahore',
      province: pkProvince.trim() || 'Punjab',
      country: pkCountry.trim() || 'Pakistan',
      address: pkAddress.trim(),
      phone: pkPhone.trim(),
      hours: pkHours.trim() || 'Mon–Sat, 9:30 AM – 8:30 PM',
      active: true,
    };
    persistConfig(
      upsertPickupInConfig(config, loc),
      editingPickupId ? 'Pickup branch updated.' : 'Pickup branch added.'
    );
    setEditingPickupId(null);
    setPkName('');
    setPkAddress('');
    setPkPhone('');
  };

  // Open shipment tracking editor
  const openTrackingEditor = (row: (typeof mergedShipments)[number]) => {
    setSelectedOrderId(row.orderId);
    setCourierApiNote(null);
    if (!row.shipment && row.order) {
      const created = upsertShipmentForOrder(row.order);
      setTrkNumber(created.trackingNumber);
      setTrkCourier(created.courierName);
      setTrkStatus(created.deliveryStatus);
      setTrkEstDate(created.estimatedDeliveryDate);
    } else {
      setTrkNumber(row.trackingNumber === 'Not Assigned' ? '' : row.trackingNumber);
      setTrkCourier(row.courierName === 'Pending Assignment' ? DEFAULT_COURIERS[0] : row.courierName);
      setTrkStatus(row.deliveryStatus);
      setTrkEstDate(row.estimatedDeliveryDate);
    }
    setTrkLocation(row.city || 'Lahore Hub');
    setTrkDescription('');
  };

  const selectedShipmentRow = useMemo(
    () => mergedShipments.find((r) => r.orderId === selectedOrderId) ?? null,
    [mergedShipments, selectedOrderId]
  );

  const handleSaveTrackingUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipmentRow) return;
    const updated = updateShipmentTracking({
      orderId: selectedShipmentRow.orderId,
      trackingNumber: trkNumber.trim(),
      courierName: trkCourier.trim(),
      deliveryStatus: trkStatus,
      estimatedDeliveryDate: trkEstDate.trim(),
      eventLocation: trkLocation.trim(),
      eventDescription: trkDescription.trim(),
      source: 'admin',
      fallbackOrder: selectedShipmentRow.order,
    });
    setShipments(loadShipments());
    onUpdateOrderStatus?.(selectedShipmentRow.orderId, trkStatus);
    onOrderTrackingUpdated?.(selectedShipmentRow.orderId, {
      status: trkStatus,
      trackingNumber: updated.trackingNumber,
      courierName: updated.courierName,
      estimatedDeliveryDate: updated.estimatedDeliveryDate,
    });
    setTrkDescription('');
    notify(`Tracking updated for #${selectedShipmentRow.orderId}`);
  };

  return (
    <div className="p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
      {/* Feedback Toast */}
      {toast ? (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#054223] text-white text-xs font-extrabold shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#f6c431]" />
          <span>{toast}</span>
        </div>
      ) : null}

      {/* Header Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5ece7] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'overview', label: 'Overview', icon: Truck },
              { id: 'zones', label: 'Zones & Cities', icon: Globe },
              { id: 'methods', label: 'Methods & Rates', icon: Scale },
              { id: 'pickups', label: 'Local Pickup', icon: Store },
              { id: 'shipments', label: 'Shipments & Tracking', icon: Package },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all ${
                  active
                    ? 'bg-[#054223] text-white shadow-xs'
                    : 'bg-[#f4faf6] text-[#404942] border border-[#dce6de] hover:bg-[#e5f3ea]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#f6c431]' : 'text-[#054223]'}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            void fetchShippingConfigFromSupabase()
              .then((c) => {
                setConfig(c);
                setShipments(loadShipments());
                notify('Shipping settings synced.');
              })
              .finally(() => setIsLoading(false));
          }}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e3f4ec] hover:bg-[#d2ecdf] text-[#054223] text-[11px] font-bold disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Sync</span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: OVERVIEW                                                      */}
      {/* =================================================================== */}
      {activeTab === 'overview' ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {[
              { label: 'Active Zones', value: kpis.activeZones, sub: 'Geographic rules' },
              { label: 'Enabled Methods', value: `${kpis.enabledMethods}/5`, sub: 'Checkout active' },
              { label: 'City Rates', value: config.cityRates.length, sub: 'Custom cities' },
              { label: 'Pickup Points', value: kpis.activePickups, sub: 'Rs. 0 pickup' },
              { label: 'In Transit', value: kpis.inTransit, sub: 'Shipped / Out' },
              { label: 'Delivered', value: kpis.delivered, sub: `of ${kpis.totalShipments} total` },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-[#dce6de] bg-white p-4 flex flex-col gap-1"
              >
                <span className="text-[11px] font-bold text-[#707971]">
                  {card.label}
                </span>
                <span className="text-2xl font-extrabold text-[#054223] tabular-nums">
                  {card.value}
                </span>
                <span className="text-[10px] font-semibold text-[#55665c]">
                  {card.sub}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Quick Method Toggles */}
            <div className="lg:col-span-5 rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#101f16]">
                  Shipping Methods Status
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('methods')}
                  className="text-[11px] font-bold text-[#054223] hover:underline"
                >
                  Configure Rates →
                </button>
              </div>
              {config.methods.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#e5ece7] bg-[#f9fcfa]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#101f16] truncate">
                      {m.name}
                    </p>
                    <p className="text-[11px] text-[#55665c] truncate">
                      {m.id === 'free_shipping'
                        ? `Min order Rs. ${m.freeShippingMinOrder.toLocaleString()}`
                        : m.id === 'flat_rate'
                        ? `Fixed Rs. ${m.flatRateFee}`
                        : m.id === 'local_pickup'
                        ? `${kpis.activePickups} active branch(es) · Rs. 0`
                        : `${m.estimatedDaysMin}–${m.estimatedDaysMax} days`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      persistConfig(
                        updateMethodInConfig(config, m.id, { enabled: !m.enabled }),
                        `${m.name} ${m.enabled ? 'disabled' : 'enabled'}.`
                      )
                    }
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold shrink-0 transition-colors ${
                      m.enabled
                        ? 'bg-[#054223] text-white'
                        : 'bg-[#e5e7eb] text-[#4b5563]'
                    }`}
                  >
                    {m.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>

            {/* Recent Shipments */}
            <div className="lg:col-span-7 rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#101f16]">
                  Recent Shipments ({mergedShipments.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('shipments')}
                  className="text-[11px] font-bold text-[#054223] hover:underline"
                >
                  Manage All Shipments →
                </button>
              </div>
              {mergedShipments.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#707971] rounded-xl bg-[#f8faf8] border border-dashed border-[#cbd5ce]">
                  No orders or shipments recorded yet.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {mergedShipments.slice(0, 6).map((row) => (
                    <div
                      key={row.orderId}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-[#e5ece7] hover:bg-[#f7fcf8] text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-[#101f16]">
                          #{row.orderId} · {row.customerName}
                        </p>
                        <p className="text-[11px] text-[#55665c] truncate">
                          {row.city}, {row.country} · Tracking:{' '}
                          <span className="font-mono font-bold text-[#054223]">
                            {row.trackingNumber}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${statusBadgeClass(
                            row.deliveryStatus
                          )}`}
                        >
                          {row.deliveryStatus}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('shipments');
                            openTrackingEditor(row);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#e3f4ec] text-[#054223] text-[10px] font-extrabold hover:bg-[#d2ecdf]"
                        >
                          Track / Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* TAB 2: ZONES & CITIES                                                */}
      {/* =================================================================== */}
      {activeTab === 'zones' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveZone}
            className="lg:col-span-5 rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#101f16]">
                {editingZoneId ? 'Edit Shipping Zone' : 'Add Shipping Zone'}
              </h3>
              {editingZoneId ? (
                <button
                  type="button"
                  onClick={resetZoneForm}
                  className="text-[11px] font-bold text-[#ba1a1a] hover:underline"
                >
                  Cancel Edit
                </button>
              ) : null}
            </div>

            {zoneError ? (
              <p className="text-xs font-bold text-[#ba1a1a] bg-[#fff2f2] border border-[#f5c2c2] rounded-lg px-3 py-2">
                {zoneError}
              </p>
            ) : null}

            <input
              type="text"
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
              placeholder="Zone Name (e.g. Punjab Express Zone) *"
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs focus:outline-none focus:border-[#054223]"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-[11px] font-bold text-[#404942]">
                Countries (comma-sep)
                <input
                  type="text"
                  value={zoneCountries}
                  onChange={(e) => setZoneCountries(e.target.value)}
                  placeholder="Pakistan"
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs font-normal"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-bold text-[#404942]">
                Provinces (* for all)
                <input
                  type="text"
                  value={zoneProvinces}
                  onChange={(e) => setZoneProvinces(e.target.value)}
                  placeholder="Punjab, Sindh or *"
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs font-normal"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-[11px] font-bold text-[#404942]">
              Cities (comma-separated, leave blank or * for all)
              <input
                type="text"
                value={zoneCities}
                onChange={(e) => setZoneCities(e.target.value)}
                placeholder="Lahore, Kasur, Sheikhupura or *"
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs font-normal"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 text-[11px] font-bold text-[#404942]">
                Min Days
                <input
                  type="number"
                  min={0}
                  value={zoneMinDays}
                  onChange={(e) => setZoneMinDays(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-bold text-[#404942]">
                Max Days
                <input
                  type="number"
                  min={0}
                  value={zoneMaxDays}
                  onChange={(e) => setZoneMaxDays(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-bold text-[#404942]">
                Priority
                <input
                  type="number"
                  value={zonePriority}
                  onChange={(e) => setZonePriority(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
                />
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold text-[#404942]">
                Allowed Shipping Methods
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_METHOD_TYPES.map((m) => {
                  const checked = zoneMethods.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setZoneMethods((prev) =>
                          checked
                            ? prev.filter((id) => id !== m.id)
                            : [...prev, m.id]
                        )
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                        checked
                          ? 'bg-[#054223] text-white border-[#054223]'
                          : 'bg-[#f8faf8] text-[#55665c] border-[#cbd5ce]'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="py-2.5 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingZoneId ? 'Save Zone Changes' : 'Create Shipping Zone'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 flex flex-col gap-3">
            {config.zones
              .slice()
              .sort((a, b) => b.priority - a.priority)
              .map((z) => (
                <div
                  key={z.id}
                  className="rounded-2xl border border-[#dce6de] bg-white p-4 flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[#054223]" />
                      <h4 className="text-sm font-extrabold text-[#101f16]">{z.name}</h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#f0faf4] text-[#054223] border border-[#cbe8dc]">
                        Priority {z.priority}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          persistConfig(
                            upsertZoneInConfig(config, {
                              ...z,
                              active: !z.active,
                              updatedAt: new Date().toISOString(),
                            }),
                            `${z.name} ${z.active ? 'disabled' : 'enabled'}.`
                          )
                        }
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          z.active ? 'bg-[#054223] text-white' : 'bg-[#e5e7eb] text-[#4b5563]'
                        }`}
                      >
                        {z.active ? 'Active' : 'Inactive'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingZoneId(z.id);
                          setZoneName(z.name);
                          setZoneCountries(z.countries.join(', '));
                          setZoneProvinces(z.provinces.join(', '));
                          setZoneCities(z.cities.join(', '));
                          setZonePriority(String(z.priority));
                          setZoneMinDays(String(z.estimatedDaysMin));
                          setZoneMaxDays(String(z.estimatedDaysMax));
                          setZoneMethods(z.allowedMethods);
                        }}
                        className="p-1.5 rounded-lg bg-[#e3f4ec] text-[#054223] hover:bg-[#d2ecdf]"
                        title="Edit Zone"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            title: `Delete "${z.name}"?`,
                            message:
                              'Customers in this region will fall back to the next matching shipping zone.',
                            onConfirm: () => {
                              persistConfig(
                                deleteZoneFromConfig(config, z.id),
                                `Deleted zone ${z.name}.`
                              );
                              setConfirmDelete(null);
                            },
                          })
                        }
                        className="p-1.5 rounded-lg bg-[#fff2f2] text-[#ba1a1a] hover:bg-[#fee2e2]"
                        title="Delete Zone"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-[11px] text-[#404942] flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      <strong>Countries:</strong> {z.countries.join(', ')}
                    </span>
                    <span>
                      <strong>Provinces:</strong> {z.provinces.join(', ')}
                    </span>
                    <span>
                      <strong>Cities:</strong> {z.cities.join(', ')}
                    </span>
                    <span>
                      <strong>ETA:</strong> {z.estimatedDaysMin}–{z.estimatedDaysMax} days
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {z.allowedMethods.map((m) => (
                      <span
                        key={m}
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#f4faf6] text-[#054223] border border-[#dce6de]"
                      >
                        {m.replace('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* TAB 3: METHODS & RATES (Flat, Free, City-Based, Weight-Based)        */}
      {/* =================================================================== */}
      {activeTab === 'methods' ? (
        <div className="flex flex-col gap-6">
          {/* Master Method Settings */}
          <div className="rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-4">
            <h3 className="text-sm font-extrabold text-[#101f16]">
              Shipping Methods &amp; Estimated Delivery Days
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {config.methods.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[#dce6de] bg-[#f9fcfa] p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#101f16]">
                      {m.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        persistConfig(
                          updateMethodInConfig(config, m.id, { enabled: !m.enabled }),
                          `${m.name} ${m.enabled ? 'disabled' : 'enabled'}.`
                        )
                      }
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        m.enabled ? 'bg-[#054223] text-white' : 'bg-[#e5e7eb] text-[#4b5563]'
                      }`}
                    >
                      {m.enabled ? 'Active' : 'Off'}
                    </button>
                  </div>

                  {m.id === 'flat_rate' || m.id === 'city_based' || m.id === 'weight_based' ? (
                    <label className="text-[11px] font-bold text-[#404942] flex items-center justify-between gap-2">
                      <span>
                        {m.id === 'flat_rate' ? 'Flat Rate (Rs.)' : 'Fallback Rate (Rs.)'}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={m.flatRateFee}
                        onChange={(e) =>
                          setConfig(
                            updateMethodInConfig(config, m.id, {
                              flatRateFee: Math.max(0, Number(e.target.value) || 0),
                            })
                          )
                        }
                        className="w-24 px-2 py-1 rounded-lg border border-[#cbd5ce] bg-white text-xs text-right"
                      />
                    </label>
                  ) : null}

                  {m.id === 'free_shipping' ? (
                    <label className="text-[11px] font-bold text-[#404942] flex items-center justify-between gap-2">
                      <span>Min Order (Rs.)</span>
                      <input
                        type="number"
                        min={0}
                        value={m.freeShippingMinOrder}
                        onChange={(e) =>
                          setConfig(
                            updateMethodInConfig(config, m.id, {
                              freeShippingMinOrder: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          )
                        }
                        className="w-24 px-2 py-1 rounded-lg border border-[#cbd5ce] bg-white text-xs text-right"
                      />
                    </label>
                  ) : null}

                  {m.id === 'weight_based' ? (
                    <label className="text-[11px] font-bold text-[#404942] flex items-center justify-between gap-2">
                      <span>Extra / kg (Rs.)</span>
                      <input
                        type="number"
                        min={0}
                        value={config.extraKgRate}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            extraKgRate: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-24 px-2 py-1 rounded-lg border border-[#cbd5ce] bg-white text-xs text-right"
                      />
                    </label>
                  ) : null}

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-[#404942]">
                    <label className="flex flex-col gap-0.5">
                      Min Days
                      <input
                        type="number"
                        min={0}
                        value={m.estimatedDaysMin}
                        onChange={(e) =>
                          setConfig(
                            updateMethodInConfig(config, m.id, {
                              estimatedDaysMin: Math.max(0, Number(e.target.value) || 0),
                            })
                          )
                        }
                        className="px-2 py-1 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      Max Days
                      <input
                        type="number"
                        min={0}
                        value={m.estimatedDaysMax}
                        onChange={(e) =>
                          setConfig(
                            updateMethodInConfig(config, m.id, {
                              estimatedDaysMax: Math.max(
                                m.estimatedDaysMin,
                                Number(e.target.value) || 0
                              ),
                            })
                          )
                        }
                        className="px-2 py-1 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => persistConfig(config, 'Method rates & delivery days saved.')}
                className="px-5 py-2 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white text-xs font-extrabold"
              >
                Save Method Settings
              </button>
            </div>
          </div>

          {/* City-Based Rates CRUD */}
          <div className="rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#101f16]">
                City-Based Delivery Rates ({config.cityRates.length})
              </h3>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#707971] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  placeholder="Search city..."
                  className="pl-8 pr-3 py-1.5 rounded-full border border-[#cbd5ce] text-xs focus:outline-none focus:border-[#054223]"
                />
              </div>
            </div>

            <form
              onSubmit={handleSaveCityRate}
              className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-[#f4faf6] p-3 rounded-xl border border-[#dce6de]"
            >
              <input
                type="text"
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                placeholder="City Name *"
                required
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
              />
              <input
                type="text"
                value={cityProvince}
                onChange={(e) => setCityProvince(e.target.value)}
                placeholder="Province"
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
              />
              <select
                value={cityCountry}
                onChange={(e) => setCityCountry(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
              >
                {Object.keys(COUNTRIES_AND_PROVINCES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                value={cityRateVal}
                onChange={(e) => setCityRateVal(e.target.value)}
                placeholder="Rate (Rs.)"
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
              />
              <div className="flex gap-1">
                <input
                  type="number"
                  min={0}
                  value={cityMinDays}
                  onChange={(e) => setCityMinDays(e.target.value)}
                  placeholder="Min d"
                  className="w-1/2 px-2 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={cityMaxDays}
                  onChange={(e) => setCityMaxDays(e.target.value)}
                  placeholder="Max d"
                  className="w-1/2 px-2 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#054223] text-white text-xs font-extrabold"
              >
                {editingCityRateId ? 'Update City' : 'Add City'}
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4faf6] text-[#404942] border-b border-[#dce6de]">
                  <tr>
                    <th className="py-2.5 px-3 font-extrabold">City</th>
                    <th className="py-2.5 px-3 font-extrabold">Province</th>
                    <th className="py-2.5 px-3 font-extrabold">Country</th>
                    <th className="py-2.5 px-3 font-extrabold">Rate</th>
                    <th className="py-2.5 px-3 font-extrabold">Est. Days</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf4f0]">
                  {filteredCityRates.map((r) => (
                    <tr key={r.id} className="hover:bg-[#fafdfb]">
                      <td className="py-2 px-3 font-bold text-[#101f16]">{r.city}</td>
                      <td className="py-2 px-3 text-[#55665c]">{r.province}</td>
                      <td className="py-2 px-3 text-[#55665c]">{r.country}</td>
                      <td className="py-2 px-3 font-extrabold text-[#054223] tabular-nums">
                        Rs. {r.rate}
                      </td>
                      <td className="py-2 px-3 text-[#55665c]">
                        {r.estimatedDaysMin}–{r.estimatedDaysMax} days
                      </td>
                      <td className="py-2 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCityRateId(r.id);
                              setCityName(r.city);
                              setCityProvince(r.province);
                              setCityCountry(r.country);
                              setCityRateVal(String(r.rate));
                              setCityMinDays(String(r.estimatedDaysMin));
                              setCityMaxDays(String(r.estimatedDaysMax));
                            }}
                            className="p-1 rounded bg-[#e3f4ec] text-[#054223]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                title: `Remove rate for ${r.city}?`,
                                message: 'Orders to this city will fall back to the default rate.',
                                onConfirm: () => {
                                  persistConfig(
                                    deleteCityRateFromConfig(config, r.id),
                                    `Removed rate for ${r.city}.`
                                  );
                                  setConfirmDelete(null);
                                },
                              })
                            }
                            className="p-1 rounded bg-[#fff2f2] text-[#ba1a1a]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Weight-Based Tiers CRUD */}
          <div className="rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-4">
            <h3 className="text-sm font-extrabold text-[#101f16]">
              Weight-Based Delivery Tiers ({config.weightTiers.length})
            </h3>
            <form
              onSubmit={handleSaveWeightTier}
              className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-[#f4faf6] p-3 rounded-xl border border-[#dce6de]"
            >
              <input
                type="text"
                value={wtLabel}
                onChange={(e) => setWtLabel(e.target.value)}
                placeholder="Tier Label"
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
              />
              <input
                type="number"
                min={0}
                value={wtMin}
                onChange={(e) => setWtMin(e.target.value)}
                placeholder="Min (g)"
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
              />
              <input
                type="number"
                min={1}
                value={wtMax}
                onChange={(e) => setWtMax(e.target.value)}
                placeholder="Max (g)"
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
              />
              <input
                type="number"
                min={0}
                value={wtRate}
                onChange={(e) => setWtRate(e.target.value)}
                placeholder="Rate (Rs.)"
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
              />
              <select
                value={wtZoneId}
                onChange={(e) => setWtZoneId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
              >
                <option value="">All Zones (Global)</option>
                {config.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#054223] text-white text-xs font-extrabold"
              >
                {editingWeightId ? 'Update Tier' : 'Add Tier'}
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4faf6] text-[#404942] border-b border-[#dce6de]">
                  <tr>
                    <th className="py-2.5 px-3 font-extrabold">Label</th>
                    <th className="py-2.5 px-3 font-extrabold">Weight Range</th>
                    <th className="py-2.5 px-3 font-extrabold">Zone Scope</th>
                    <th className="py-2.5 px-3 font-extrabold">Rate</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf4f0]">
                  {config.weightTiers.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2 px-3 font-bold text-[#101f16]">{t.label}</td>
                      <td className="py-2 px-3 text-[#55665c] tabular-nums">
                        {formatWeight(t.minWeightGrams)} – {formatWeight(t.maxWeightGrams)}
                      </td>
                      <td className="py-2 px-3 text-[#55665c]">
                        {t.zoneId
                          ? config.zones.find((z) => z.id === t.zoneId)?.name || t.zoneId
                          : 'Global (Domestic)'}
                      </td>
                      <td className="py-2 px-3 font-extrabold text-[#054223] tabular-nums">
                        Rs. {t.rate}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingWeightId(t.id);
                              setWtLabel(t.label);
                              setWtMin(String(t.minWeightGrams));
                              setWtMax(String(t.maxWeightGrams));
                              setWtRate(String(t.rate));
                              setWtZoneId(t.zoneId || '');
                            }}
                            className="p-1 rounded bg-[#e3f4ec] text-[#054223]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                title: `Delete "${t.label}"?`,
                                message: 'Orders in this weight bracket will use the next tier.',
                                onConfirm: () => {
                                  persistConfig(
                                    deleteWeightTierFromConfig(config, t.id),
                                    `Deleted weight tier ${t.label}.`
                                  );
                                  setConfirmDelete(null);
                                },
                              })
                            }
                            className="p-1 rounded bg-[#fff2f2] text-[#ba1a1a]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* TAB 4: LOCAL PICKUP LOCATIONS                                        */}
      {/* =================================================================== */}
      {activeTab === 'pickups' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSavePickup}
            className="lg:col-span-5 rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-3"
          >
            <h3 className="text-sm font-extrabold text-[#101f16]">
              {editingPickupId ? 'Edit Pickup Location' : 'Add Local Pickup Branch'}
            </h3>
            <input
              type="text"
              required
              value={pkName}
              onChange={(e) => setPkName(e.target.value)}
              placeholder="Branch / Dawakhana Name *"
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={pkCity}
                onChange={(e) => setPkCity(e.target.value)}
                placeholder="City *"
                required
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
              />
              <input
                type="text"
                value={pkProvince}
                onChange={(e) => setPkProvince(e.target.value)}
                placeholder="Province"
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
              />
            </div>
            <input
              type="text"
              value={pkCountry}
              onChange={(e) => setPkCountry(e.target.value)}
              placeholder="Country"
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
            />
            <input
              type="text"
              required
              value={pkAddress}
              onChange={(e) => setPkAddress(e.target.value)}
              placeholder="Complete Street Address *"
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
            />
            <input
              type="text"
              required
              value={pkPhone}
              onChange={(e) => setPkPhone(e.target.value)}
              placeholder="Contact Phone *"
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
            />
            <input
              type="text"
              value={pkHours}
              onChange={(e) => setPkHours(e.target.value)}
              placeholder="Pickup Hours (e.g. Mon–Sat 9–8 PM)"
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
            />
            <button
              type="submit"
              className="py-2.5 rounded-xl bg-[#054223] text-white text-xs font-extrabold"
            >
              {editingPickupId ? 'Update Branch' : 'Add Pickup Branch (Rs. 0)'}
            </button>
          </form>

          <div className="lg:col-span-7 flex flex-col gap-3">
            {config.pickupLocations.map((loc) => (
              <div
                key={loc.id}
                className="rounded-2xl border border-[#dce6de] bg-white p-4 flex items-start justify-between gap-3"
              >
                <div className="flex flex-col gap-1 text-xs">
                  <div className="flex items-center gap-2">
                    <Store className="w-4 h-4 text-[#054223]" />
                    <span className="font-extrabold text-[#101f16]">{loc.name}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e3f4ec] text-[#054223]">
                      Rs. 0 Pickup
                    </span>
                  </div>
                  <p className="text-[#404942] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#707971]" />
                    <span>
                      {loc.address}, {loc.city}, {loc.province} ({loc.country})
                    </span>
                  </p>
                  <p className="text-[#55665c] flex items-center gap-2">
                    <span>Phone: {loc.phone}</span>
                    <span>·</span>
                    <Clock className="w-3.5 h-3.5 inline" />
                    <span>{loc.hours}</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPickupId(loc.id);
                      setPkName(loc.name);
                      setPkCity(loc.city);
                      setPkProvince(loc.province);
                      setPkCountry(loc.country);
                      setPkAddress(loc.address);
                      setPkPhone(loc.phone);
                      setPkHours(loc.hours);
                    }}
                    className="p-1.5 rounded-lg bg-[#e3f4ec] text-[#054223]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        title: `Delete "${loc.name}"?`,
                        message: 'Customers will no longer see this branch for Local Pickup.',
                        onConfirm: () => {
                          persistConfig(
                            deletePickupFromConfig(config, loc.id),
                            `Deleted pickup location ${loc.name}.`
                          );
                          setConfirmDelete(null);
                        },
                      })
                    }
                    className="p-1.5 rounded-lg bg-[#fff2f2] text-[#ba1a1a]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* TAB 5: SHIPMENTS & TRACKING                                          */}
      {/* =================================================================== */}
      {activeTab === 'shipments' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#707971] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={shipmentSearch}
                  onChange={(e) => setShipmentSearch(e.target.value)}
                  placeholder="Search Order ID, Tracking #, customer, city..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
                />
              </div>
              <select
                value={shipmentStatusFilter}
                onChange={(e) => setShipmentStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#cbd5ce] bg-white text-xs font-bold"
              >
                <option value="All">All Statuses</option>
                {DELIVERY_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl border border-[#dce6de] bg-white overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4faf6] text-[#404942] border-b border-[#dce6de]">
                  <tr>
                    <th className="py-2.5 px-3 font-extrabold">Order / Tracking</th>
                    <th className="py-2.5 px-3 font-extrabold">Customer</th>
                    <th className="py-2.5 px-3 font-extrabold">Method &amp; Fee</th>
                    <th className="py-2.5 px-3 font-extrabold">Status</th>
                    <th className="py-2.5 px-3 font-extrabold text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf4f0]">
                  {filteredShipments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#707971]">
                        No matching shipments found.
                      </td>
                    </tr>
                  ) : (
                    filteredShipments.map((row) => {
                      const active = selectedOrderId === row.orderId;
                      return (
                        <tr
                          key={row.orderId}
                          className={active ? 'bg-[#edf8f1]' : 'hover:bg-[#fafdfb]'}
                        >
                          <td className="py-2.5 px-3">
                            <p className="font-extrabold text-[#101f16]">#{row.orderId}</p>
                            <p className="text-[10px] font-mono text-[#054223]">
                              {row.trackingNumber}
                            </p>
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-bold text-[#101f16]">{row.customerName}</p>
                            <p className="text-[10px] text-[#55665c]">
                              {row.city}, {row.country} · {formatWeight(row.totalWeightGrams)}
                            </p>
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-semibold text-[#101f16]">
                              {row.shippingMethodName}
                            </p>
                            <p className="text-[10px] font-extrabold text-[#054223]">
                              {row.shippingCost === 0 ? 'FREE' : `Rs. ${row.shippingCost}`}
                            </p>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${statusBadgeClass(
                                row.deliveryStatus
                              )}`}
                            >
                              {row.deliveryStatus}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => openTrackingEditor(row)}
                              className="px-3 py-1 rounded-lg bg-[#054223] text-white text-[10px] font-extrabold hover:bg-[#032e18]"
                            >
                              Update
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Tracking Editor Panel */}
          <div className="xl:col-span-5 rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-4">
            {selectedShipmentRow ? (
              <>
                <div className="flex items-center justify-between border-b border-[#e5ece7] pb-2.5">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#101f16]">
                      Manage Shipment #{selectedShipmentRow.orderId}
                    </h3>
                    <p className="text-[11px] text-[#55665c]">
                      {selectedShipmentRow.customerName} · {selectedShipmentRow.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(null)}
                    className="p-1 rounded-lg hover:bg-[#f0f4f1]"
                  >
                    <X className="w-4 h-4 text-[#55665c]" />
                  </button>
                </div>

                <form onSubmit={handleSaveTrackingUpdate} className="flex flex-col gap-3">
                  <label className="text-[11px] font-bold text-[#404942] flex flex-col gap-1">
                    Tracking Number
                    <input
                      type="text"
                      value={trkNumber}
                      onChange={(e) => setTrkNumber(e.target.value)}
                      placeholder="e.g. TRK-KM5952-4401"
                      className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs font-mono"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] font-bold text-[#404942] flex flex-col gap-1">
                      Courier
                      <select
                        value={trkCourier}
                        onChange={(e) => setTrkCourier(e.target.value)}
                        className="px-2.5 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                      >
                        {DEFAULT_COURIERS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-[11px] font-bold text-[#404942] flex flex-col gap-1">
                      Delivery Status
                      <select
                        value={trkStatus}
                        onChange={(e) => setTrkStatus(e.target.value as DeliveryStatus)}
                        className="px-2.5 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                      >
                        {DELIVERY_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] font-bold text-[#404942] flex flex-col gap-1">
                      Estimated Delivery Date
                      <input
                        type="text"
                        value={trkEstDate}
                        onChange={(e) => setTrkEstDate(e.target.value)}
                        placeholder="e.g. Dec 29 – Dec 31, 2026"
                        className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
                      />
                    </label>
                    <label className="text-[11px] font-bold text-[#404942] flex flex-col gap-1">
                      Event Location
                      <input
                        type="text"
                        value={trkLocation}
                        onChange={(e) => setTrkLocation(e.target.value)}
                        placeholder="Lahore Sorting Hub"
                        className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
                      />
                    </label>
                  </div>
                  <label className="text-[11px] font-bold text-[#404942] flex flex-col gap-1">
                    Add Tracking Event Note (optional)
                    <textarea
                      rows={2}
                      value={trkDescription}
                      onChange={(e) => setTrkDescription(e.target.value)}
                      placeholder="e.g. Parcel scanned and dispatched via TCS Express..."
                      className="px-3 py-2 rounded-lg border border-[#cbd5ce] text-xs"
                    />
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white text-xs font-extrabold"
                    >
                      Save Tracking &amp; Add Event
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCourierApiNote(
                          'No live courier API key configured (TCS/Leopards/PostEx). Manual admin tracking updates are active.'
                        )
                      }
                      className="px-3 py-2.5 rounded-xl border border-[#cbd5ce] bg-[#f8faf8] text-[#054223] text-xs font-bold"
                    >
                      Sync API
                    </button>
                  </div>
                  {courierApiNote ? (
                    <p className="text-[11px] font-semibold text-[#55665c] bg-[#fffbeb] border border-[#fde68a] rounded-lg px-3 py-2">
                      {courierApiNote}
                    </p>
                  ) : null}
                </form>

                {/* Event History */}
                <div className="border-t border-[#e5ece7] pt-3 flex flex-col gap-2">
                  <span className="text-xs font-extrabold text-[#101f16]">
                    Shipment Timeline ({selectedShipmentRow.shipment?.events.length ?? 0})
                  </span>
                  <div className="max-h-52 overflow-y-auto flex flex-col gap-2 pr-1">
                    {(selectedShipmentRow.shipment?.events ?? []).map((ev) => (
                      <div
                        key={ev.id}
                        className="p-2.5 rounded-xl bg-[#f4faf6] border border-[#dce6de] text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2 font-extrabold text-[#054223]">
                          <span>{ev.status}</span>
                          <span className="text-[10px] font-normal text-[#55665c]">
                            {new Date(ev.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[#404942] mt-0.5">{ev.description}</p>
                        <p className="text-[10px] text-[#707971] mt-0.5">
                          Location: {ev.location} · Source: {ev.source || 'admin'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-[#707971] flex flex-col items-center gap-2">
                <Truck className="w-7 h-7 text-[#054223] opacity-60" />
                <p className="font-semibold">
                  Select an order on the left to assign a Tracking Number, Courier, Delivery Status, or add shipment events.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Confirmation Dialog */}
      {confirmDelete ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#dce6de] max-w-sm w-full p-5 shadow-xl flex flex-col gap-3">
            <h4 className="text-sm font-extrabold text-[#101f16]">
              {confirmDelete.title}
            </h4>
            <p className="text-xs text-[#55665c]">{confirmDelete.message}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-1.5 rounded-lg border border-[#cbd5ce] text-xs font-bold text-[#404942]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete.onConfirm}
                className="px-4 py-1.5 rounded-lg bg-[#ba1a1a] text-white text-xs font-extrabold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
