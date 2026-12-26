import type {
  CalculatedShippingOption,
  CartItem,
  DeliveryStatus,
  Product,
  ShippingConfig,
  ShippingMethodType,
  ShippingZone,
} from '../types';

export const COUNTRIES_AND_PROVINCES: Record<string, string[]> = {
  Pakistan: [
    'Punjab',
    'Sindh',
    'Islamabad Capital Territory',
    'Khyber Pakhtunkhwa',
    'Balochistan',
    'Gilgit-Baltistan',
    'Azad Kashmir',
  ],
  'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman'],
  'Saudi Arabia': ['Riyadh', 'Jeddah', 'Dammam', 'Makkah'],
  'United Kingdom': ['England', 'Scotland', 'Wales', 'Northern Ireland'],
  'United States': ['California', 'Texas', 'New York', 'Illinois', 'Florida'],
};

export const PROVINCE_CITY_MAP: Record<string, string[]> = {
  Punjab: [
    'Lahore',
    'Rawalpindi',
    'Faisalabad',
    'Multan',
    'Gujranwala',
    'Sialkot',
    'Bahawalpur',
    'Sargodha',
    'Sheikhupura',
    'Jhelum',
    'Gujrat',
    'Rahim Yar Khan',
    'Sahiwal',
    'Okara',
    'Kasur',
  ],
  Sindh: ['Karachi', 'Hyderabad', 'Sukkur', 'Larkana', 'Mirpurkhas', 'Nawabshah'],
  'Islamabad Capital Territory': ['Islamabad'],
  'Khyber Pakhtunkhwa': ['Peshawar', 'Abbottabad', 'Mardan', 'Swat', 'Kohat', 'Bannu'],
  Balochistan: ['Quetta', 'Gwadar', 'Turbat', 'Khuzdar'],
  'Gilgit-Baltistan': ['Gilgit', 'Skardu', 'Hunza'],
  'Azad Kashmir': ['Muzaffarabad', 'Mirpur', 'Rawalakot'],
  Dubai: ['Dubai'],
  'Abu Dhabi': ['Abu Dhabi', 'Al Ain'],
  Sharjah: ['Sharjah'],
  Ajman: ['Ajman'],
  Riyadh: ['Riyadh'],
  Jeddah: ['Jeddah'],
  Dammam: ['Dammam'],
  Makkah: ['Makkah'],
  England: ['London', 'Birmingham', 'Manchester', 'Leeds'],
  Scotland: ['Glasgow', 'Edinburgh'],
  Wales: ['Cardiff'],
  'Northern Ireland': ['Belfast'],
  California: ['Los Angeles', 'San Francisco', 'San Diego'],
  Texas: ['Houston', 'Dallas', 'Austin'],
  'New York': ['New York City', 'Buffalo'],
  Illinois: ['Chicago'],
  Florida: ['Miami', 'Orlando'],
};

export const DEFAULT_COURIERS = [
  'TCS Express',
  'Leopards Courier',
  'PostEx',
  'Trax',
  'M&P Express',
  'Pakistan Post',
  'Karar Matab Rider',
  'Branch Pickup Counter',
  'DHL Express',
] as const;

export const DELIVERY_STATUS_STEPS: {
  status: DeliveryStatus;
  shortLabel: string;
  description: string;
}[] = [
  {
    status: 'Order Confirmed',
    shortLabel: 'Order Confirmed',
    description: 'Order received and verified by Karar Matab Dawakhana.',
  },
  {
    status: 'Processing',
    shortLabel: 'Processing',
    description: 'Herbal formulations are freshly packed and quality-checked.',
  },
  {
    status: 'Shipped',
    shortLabel: 'Shipped',
    description: 'Parcel handed over to the courier hub with tracking ID.',
  },
  {
    status: 'Out for Delivery',
    shortLabel: 'Out for Delivery',
    description: 'Courier rider is on the way to your delivery address.',
  },
  {
    status: 'Delivered',
    shortLabel: 'Delivered',
    description: 'Parcel delivered successfully. Thank you for trusting us!',
  },
];

export function createDefaultShippingConfig(): ShippingConfig {
  const now = new Date().toISOString();
  return {
    extraKgRate: 120,
    defaultItemWeightGrams: 250,
    updatedAt: now,
    methods: [
      {
        id: 'free_shipping',
        name: 'Free Shipping',
        description: 'Complimentary delivery on qualifying orders',
        enabled: true,
        flatRateFee: 0,
        freeShippingMinOrder: 2000,
        estimatedDaysMin: 2,
        estimatedDaysMax: 4,
        sortOrder: 1,
      },
      {
        id: 'flat_rate',
        name: 'Flat Rate Shipping',
        description: 'Fixed nationwide parcel rate regardless of weight',
        enabled: true,
        flatRateFee: 220,
        freeShippingMinOrder: 0,
        estimatedDaysMin: 2,
        estimatedDaysMax: 5,
        sortOrder: 2,
      },
      {
        id: 'city_based',
        name: 'City-Based Delivery',
        description: 'Tailored delivery rate for your selected city',
        enabled: true,
        flatRateFee: 200,
        freeShippingMinOrder: 0,
        estimatedDaysMin: 1,
        estimatedDaysMax: 4,
        sortOrder: 3,
      },
      {
        id: 'weight_based',
        name: 'Weight-Based Shipping',
        description: 'Calculated from total parcel weight in grams / kg',
        enabled: true,
        flatRateFee: 180,
        freeShippingMinOrder: 0,
        estimatedDaysMin: 2,
        estimatedDaysMax: 5,
        sortOrder: 4,
      },
      {
        id: 'local_pickup',
        name: 'Local Pickup (Dawakhana)',
        description: 'Collect in person with zero shipping cost',
        enabled: true,
        flatRateFee: 0,
        freeShippingMinOrder: 0,
        estimatedDaysMin: 0,
        estimatedDaysMax: 1,
        sortOrder: 5,
      },
    ],
    zones: [
      {
        id: 'zone-lahore',
        name: 'Lahore Local Zone',
        countries: ['Pakistan'],
        provinces: ['Punjab'],
        cities: ['Lahore'],
        allowedMethods: [
          'free_shipping',
          'local_pickup',
          'city_based',
          'flat_rate',
          'weight_based',
        ],
        estimatedDaysMin: 1,
        estimatedDaysMax: 2,
        active: true,
        priority: 100,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zone-major',
        name: 'Major Cities Zone',
        countries: ['Pakistan'],
        provinces: ['Punjab', 'Sindh', 'Islamabad Capital Territory'],
        cities: ['Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan'],
        allowedMethods: [
          'free_shipping',
          'city_based',
          'flat_rate',
          'weight_based',
          'local_pickup',
        ],
        estimatedDaysMin: 2,
        estimatedDaysMax: 3,
        active: true,
        priority: 80,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zone-nationwide',
        name: 'Pakistan Nationwide Zone',
        countries: ['Pakistan'],
        provinces: ['*'],
        cities: ['*'],
        allowedMethods: ['free_shipping', 'flat_rate', 'city_based', 'weight_based'],
        estimatedDaysMin: 3,
        estimatedDaysMax: 6,
        active: true,
        priority: 50,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zone-international',
        name: 'International Express Zone',
        countries: [
          'United Arab Emirates',
          'Saudi Arabia',
          'United Kingdom',
          'United States',
        ],
        provinces: ['*'],
        cities: ['*'],
        allowedMethods: ['weight_based', 'flat_rate'],
        estimatedDaysMin: 7,
        estimatedDaysMax: 14,
        active: true,
        priority: 40,
        createdAt: now,
        updatedAt: now,
      },
    ],
    cityRates: [
      {
        id: 'rate-lhr',
        city: 'Lahore',
        province: 'Punjab',
        country: 'Pakistan',
        rate: 150,
        estimatedDaysMin: 1,
        estimatedDaysMax: 2,
        active: true,
      },
      {
        id: 'rate-rwp',
        city: 'Rawalpindi',
        province: 'Punjab',
        country: 'Pakistan',
        rate: 180,
        estimatedDaysMin: 1,
        estimatedDaysMax: 2,
        active: true,
      },
      {
        id: 'rate-isb',
        city: 'Islamabad',
        province: 'Islamabad Capital Territory',
        country: 'Pakistan',
        rate: 190,
        estimatedDaysMin: 2,
        estimatedDaysMax: 3,
        active: true,
      },
      {
        id: 'rate-khi',
        city: 'Karachi',
        province: 'Sindh',
        country: 'Pakistan',
        rate: 220,
        estimatedDaysMin: 2,
        estimatedDaysMax: 4,
        active: true,
      },
      {
        id: 'rate-fsd',
        city: 'Faisalabad',
        province: 'Punjab',
        country: 'Pakistan',
        rate: 180,
        estimatedDaysMin: 2,
        estimatedDaysMax: 3,
        active: true,
      },
      {
        id: 'rate-mul',
        city: 'Multan',
        province: 'Punjab',
        country: 'Pakistan',
        rate: 200,
        estimatedDaysMin: 2,
        estimatedDaysMax: 3,
        active: true,
      },
      {
        id: 'rate-psh',
        city: 'Peshawar',
        province: 'Khyber Pakhtunkhwa',
        country: 'Pakistan',
        rate: 250,
        estimatedDaysMin: 3,
        estimatedDaysMax: 5,
        active: true,
      },
      {
        id: 'rate-qta',
        city: 'Quetta',
        province: 'Balochistan',
        country: 'Pakistan',
        rate: 320,
        estimatedDaysMin: 4,
        estimatedDaysMax: 6,
        active: true,
      },
      {
        id: 'rate-skt',
        city: 'Sialkot',
        province: 'Punjab',
        country: 'Pakistan',
        rate: 190,
        estimatedDaysMin: 2,
        estimatedDaysMax: 3,
        active: true,
      },
      {
        id: 'rate-guj',
        city: 'Gujranwala',
        province: 'Punjab',
        country: 'Pakistan',
        rate: 180,
        estimatedDaysMin: 2,
        estimatedDaysMax: 3,
        active: true,
      },
    ],
    weightTiers: [
      {
        id: 'wt-light',
        label: 'Light Parcel (0 – 500g)',
        minWeightGrams: 0,
        maxWeightGrams: 500,
        rate: 160,
        active: true,
      },
      {
        id: 'wt-std',
        label: 'Standard Parcel (501g – 1kg)',
        minWeightGrams: 501,
        maxWeightGrams: 1000,
        rate: 220,
        active: true,
      },
      {
        id: 'wt-med',
        label: 'Medium Parcel (1kg – 2kg)',
        minWeightGrams: 1001,
        maxWeightGrams: 2000,
        rate: 320,
        active: true,
      },
      {
        id: 'wt-heavy',
        label: 'Heavy Parcel (2kg – 5kg)',
        minWeightGrams: 2001,
        maxWeightGrams: 5000,
        rate: 480,
        active: true,
      },
      {
        id: 'wt-intl',
        label: 'International Base (0 – 1kg)',
        minWeightGrams: 0,
        maxWeightGrams: 1000,
        rate: 4500,
        zoneId: 'zone-international',
        active: true,
      },
    ],
    pickupLocations: [
      {
        id: 'pickup-lhr-hq',
        name: 'Karar Matab Main Dawakhana (Lahore)',
        city: 'Lahore',
        province: 'Punjab',
        country: 'Pakistan',
        address: '14-B Main Market, Gulberg II, Lahore',
        phone: '0305-8886882',
        hours: 'Mon–Sat, 9:30 AM – 8:30 PM',
        active: true,
      },
      {
        id: 'pickup-rwp-branch',
        name: 'Karar Matab Saddar Clinic (Rawalpindi)',
        city: 'Rawalpindi',
        province: 'Punjab',
        country: 'Pakistan',
        address: 'Shop 7, Herbal Arcade, Saddar, Rawalpindi',
        phone: '0300-1116282',
        hours: 'Mon–Sat, 10:00 AM – 8:00 PM',
        active: true,
      },
    ],
  };
}

function norm(v?: string): string {
  return (v ?? '').trim().toLowerCase();
}

export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(grams % 1000 === 0 ? 1 : 2)} kg`;
  }
  return `${Math.max(0, Math.round(grams))} g`;
}

export function parseWeightFromPackSize(
  packSize?: string,
  fallbackGrams = 250
): number {
  if (!packSize) return fallbackGrams;
  const s = packSize.toLowerCase();
  const kgMatch = s.match(/(\d+(?:\.\d+)?)\s*kg/);
  if (kgMatch) return Math.round(parseFloat(kgMatch[1]) * 1000);
  const gMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:g|gm|gram|grams|ml)\b/);
  if (gMatch) return Math.max(50, Math.round(parseFloat(gMatch[1])));
  return fallbackGrams;
}

export function computeCartWeightGrams(
  items: CartItem[],
  products: Pick<Product, 'id' | 'weightGrams' | 'packSize'>[],
  defaultItemWeightGrams = 250
): number {
  const byId = new Map(products.map((p) => [p.id, p]));
  return items.reduce((sum, item) => {
    const product = byId.get(item.id);
    const unitWeight =
      product?.weightGrams && product.weightGrams > 0
        ? product.weightGrams
        : parseWeightFromPackSize(
            item.packSize || product?.packSize,
            defaultItemWeightGrams
          );
    return sum + unitWeight * Math.max(1, item.quantity);
  }, 0);
}

export function formatEstimatedDeliveryDate(
  daysMin: number,
  daysMax: number,
  baseDate = new Date()
): string {
  if (daysMax === 0) return 'Ready Today';
  const addBusinessDays = (start: Date, days: number) => {
    const d = new Date(start);
    let added = 0;
    while (added < days) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0) {
        added += 1;
      }
    }
    return d;
  };
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const minDate = addBusinessDays(baseDate, Math.max(0, daysMin));
  const maxDate = addBusinessDays(baseDate, Math.max(daysMin, daysMax));
  if (daysMin === daysMax || daysMin === 0) {
    return `${fmt(minDate)} – ${fmt(maxDate)}`;
  }
  return `${fmt(minDate)} – ${fmt(maxDate)}`;
}

export function formatEstimatedDaysLabel(daysMin: number, daysMax: number): string {
  if (daysMin === 0 && daysMax === 0) return 'Same-day pickup';
  if (daysMin === 0 && daysMax === 1) return 'Ready in 2–24 hours';
  if (daysMin === daysMax) return `${daysMin} business day${daysMin === 1 ? '' : 's'}`;
  return `${daysMin}–${daysMax} business days`;
}

export function generateTrackingNumber(orderId: string): string {
  const clean = orderId.trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `TRK-${clean}-${suffix}`;
}

export function matchShippingZone(
  country: string,
  province: string,
  city: string,
  config: ShippingConfig
): ShippingZone | null {
  const cCountry = norm(country || 'Pakistan');
  const cProv = norm(province);
  const cCity = norm(city);

  const activeZones = [...config.zones]
    .filter((z) => z.active)
    .sort((a, b) => b.priority - a.priority);

  // 1. Exact city + country match
  const exactCity = activeZones.find(
    (z) =>
      z.countries.some((c) => c === '*' || norm(c) === cCountry) &&
      z.cities.some((ct) => ct !== '*' && norm(ct) === cCity)
  );
  if (exactCity) return exactCity;

  // 2. Exact province + country match (with wildcard city)
  if (cProv) {
    const exactProv = activeZones.find(
      (z) =>
        z.countries.some((c) => c === '*' || norm(c) === cCountry) &&
        z.provinces.some((p) => p !== '*' && norm(p) === cProv) &&
        z.cities.some((ct) => ct === '*')
    );
    if (exactProv) return exactProv;
  }

  // 3. Country match (wildcard province/city)
  const countryMatch = activeZones.find(
    (z) =>
      z.countries.some((c) => norm(c) === cCountry) &&
      z.provinces.some((p) => p === '*')
  );
  if (countryMatch) return countryMatch;

  // 4. Global wildcard fallback
  return (
    activeZones.find((z) => z.countries.some((c) => c === '*')) ||
    activeZones[0] ||
    null
  );
}

export interface CalculateShippingInput {
  country: string;
  province: string;
  city: string;
  subtotalAfterDiscount: number;
  totalWeightGrams: number;
  config: ShippingConfig;
  referenceDate?: Date;
}

export function calculateAvailableShippingOptions(
  input: CalculateShippingInput
): {
  matchedZone: ShippingZone | null;
  options: CalculatedShippingOption[];
  freeShippingThreshold: number;
} {
  const {
    country,
    province,
    city,
    subtotalAfterDiscount,
    totalWeightGrams,
    config,
    referenceDate,
  } = input;

  const matchedZone = matchShippingZone(country, province, city, config);
  const freeMethod = config.methods.find((m) => m.id === 'free_shipping');
  const freeShippingThreshold =
    freeMethod?.enabled && matchedZone?.allowedMethods.includes('free_shipping')
      ? freeMethod.freeShippingMinOrder
      : 0;

  if (!matchedZone) {
    return { matchedZone: null, options: [], freeShippingThreshold: 0 };
  }

  const allowedSet = new Set<ShippingMethodType>(matchedZone.allowedMethods);
  const activePickups = config.pickupLocations.filter(
    (loc) =>
      loc.active &&
      norm(loc.country) === norm(country || 'Pakistan')
  );
  const cityMatchPickups = activePickups.filter(
    (loc) => norm(loc.city) === norm(city)
  );
  const pickupsToShow =
    cityMatchPickups.length > 0 ? cityMatchPickups : activePickups;

  const cityRateRecord = config.cityRates.find(
    (r) =>
      r.active &&
      norm(r.country) === norm(country || 'Pakistan') &&
      norm(r.city) === norm(city)
  );

  const sortedMethods = [...config.methods].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  const options: CalculatedShippingOption[] = [];

  for (const method of sortedMethods) {
    if (!method.enabled || !allowedSet.has(method.id)) continue;

    let cost = 0;
    let eligible = true;
    let ineligibleReason: string | undefined;
    let daysMin = Math.max(method.estimatedDaysMin, matchedZone.estimatedDaysMin);
    let daysMax = Math.max(method.estimatedDaysMax, matchedZone.estimatedDaysMax);
    let badge: string | undefined;
    let description = method.description;

    if (method.id === 'flat_rate') {
      cost = Math.max(0, Math.round(method.flatRateFee));
      // International zone adjustment if flat rate chosen abroad
      if (norm(country) !== 'pakistan' && cost < 1500) {
        cost = Math.max(cost, 3500);
        description = 'International flat rate parcel shipping';
      }
      badge = 'Fixed Rate';
    } else if (method.id === 'free_shipping') {
      const minOrder = Math.max(0, method.freeShippingMinOrder);
      if (subtotalAfterDiscount >= minOrder) {
        cost = 0;
        eligible = true;
        badge = 'Unlocked';
        description = `Order meets Rs. ${minOrder.toLocaleString()} minimum for free delivery`;
      } else {
        cost = 0;
        eligible = false;
        const needed = Math.max(0, minOrder - subtotalAfterDiscount);
        ineligibleReason = `Add Rs. ${needed.toLocaleString()} more to unlock free shipping`;
        description = `Free on orders Rs. ${minOrder.toLocaleString()}+`;
      }
    } else if (method.id === 'local_pickup') {
      if (pickupsToShow.length === 0) {
        continue;
      }
      cost = 0;
      daysMin = 0;
      daysMax = 1;
      badge = 'Zero Cost';
      description = `Pick up from ${pickupsToShow[0].name}${
        pickupsToShow.length > 1 ? ` (+${pickupsToShow.length - 1} more)` : ''
      }`;
    } else if (method.id === 'city_based') {
      if (cityRateRecord) {
        cost = Math.max(0, Math.round(cityRateRecord.rate));
        daysMin = cityRateRecord.estimatedDaysMin;
        daysMax = cityRateRecord.estimatedDaysMax;
        description = `Dedicated delivery rate for ${cityRateRecord.city}`;
        badge = cityRateRecord.city;
      } else {
        cost = Math.max(0, Math.round(method.flatRateFee));
        description = `Standard regional rate for ${city || 'your city'}`;
      }
    } else if (method.id === 'weight_based') {
      const zoneTiers = config.weightTiers.filter(
        (t) => t.active && t.zoneId === matchedZone.id
      );
      const applicableTiers = (
        zoneTiers.length > 0
          ? zoneTiers
          : config.weightTiers.filter((t) => t.active && !t.zoneId)
      ).sort((a, b) => a.minWeightGrams - b.minWeightGrams);

      const safeWeight = Math.max(0, Math.round(totalWeightGrams));
      const matchedTier = applicableTiers.find(
        (t) => safeWeight >= t.minWeightGrams && safeWeight <= t.maxWeightGrams
      );

      if (matchedTier) {
        cost = Math.max(0, Math.round(matchedTier.rate));
        description = `${matchedTier.label} (${formatWeight(safeWeight)})`;
      } else if (applicableTiers.length > 0) {
        const highestTier = applicableTiers[applicableTiers.length - 1];
        const overageGrams = Math.max(0, safeWeight - highestTier.maxWeightGrams);
        const extraKg = Math.ceil(overageGrams / 1000);
        const perKg = Math.max(0, Math.round(config.extraKgRate || 120));
        cost = Math.max(0, Math.round(highestTier.rate + extraKg * perKg));
        description = `Base (${formatWeight(highestTier.maxWeightGrams)}) + ${extraKg} extra kg @ Rs. ${perKg}/kg`;
      } else {
        cost = Math.max(0, Math.round(method.flatRateFee));
      }
      badge = formatWeight(safeWeight);
    }

    if (daysMax < daysMin) daysMax = daysMin;

    options.push({
      methodType: method.id,
      name: method.name,
      description,
      cost,
      eligible,
      ineligibleReason,
      estimatedDaysMin: daysMin,
      estimatedDaysMax: daysMax,
      estimatedDaysLabel: formatEstimatedDaysLabel(daysMin, daysMax),
      estimatedDeliveryDate: formatEstimatedDeliveryDate(
        daysMin,
        daysMax,
        referenceDate
      ),
      matchedZoneName: matchedZone.name,
      isFree: cost === 0 && eligible,
      badge,
      pickupLocations: method.id === 'local_pickup' ? pickupsToShow : undefined,
    });
  }

  return {
    matchedZone,
    options,
    freeShippingThreshold,
  };
}

export function normalizeDeliveryStatus(raw?: string): DeliveryStatus {
  const s = norm(raw);
  if (s === 'cancelled' || s.includes('cancel')) return 'Cancelled';
  if (s === 'out for delivery' || s.includes('out for')) return 'Out for Delivery';
  if (s === 'delivered' || s.includes('deliver')) return 'Delivered';
  if (s === 'shipped' || s.includes('dispatch')) return 'Shipped';
  if (s === 'processing' || s.includes('pack')) return 'Processing';
  return 'Order Confirmed';
}
