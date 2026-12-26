import { BASKET_PACKAGES } from '../data/catalog';
import { BasketPackage, CouponCode, ProductReview } from '../types';

const KEYS = {
  COUPONS: 'karar_matab_coupons_v1',
  REVIEWS: 'karar_matab_reviews_v1',
  BUNDLES: 'karar_matab_custom_bundles_v1',
};

export const DEFAULT_COUPONS: CouponCode[] = [
  {
    id: 'cp-hikmat10',
    code: 'HIKMAT10',
    discountType: 'percent',
    value: 10,
    minOrder: 0,
    active: true,
    description: 'Welcome 10% off all Unani herbal formulations',
  },
  {
    id: 'cp-matab15',
    code: 'MATAB15',
    discountType: 'percent',
    value: 15,
    minOrder: 2500,
    active: true,
    description: '15% off on orders above Rs. 2,500',
  },
  {
    id: 'cp-shifa300',
    code: 'SHIFA300',
    discountType: 'flat',
    value: 300,
    minOrder: 2000,
    active: true,
    description: 'Flat Rs. 300 off herbal baskets & family packs',
  },
];

export const DEFAULT_SEEDED_REVIEWS: Record<string, ProductReview[]> = {
  'com-fasionate-care': [
    {
      id: 'rev-seed-1',
      productId: 'com-fasionate-care',
      authorName: 'Muhammad Tariq (Lahore)',
      rating: 5,
      comment: 'Pure Unani formula with noticeable relief in seasonal weakness within two weeks.',
      createdAt: '2026-02-14',
      verifiedPurchase: true,
    },
    {
      id: 'rev-seed-2',
      productId: 'com-fasionate-care',
      authorName: 'Ayesha Siddiqui (Islamabad)',
      rating: 5,
      comment: 'Clean packaging, timely Cash on Delivery parcel, and gentle on the stomach.',
      createdAt: '2026-02-02',
      verifiedPurchase: true,
    },
  ],
  'majoon-e-aziz': [
    {
      id: 'rev-seed-3',
      productId: 'majoon-e-aziz',
      authorName: 'Imran Qureshi (Karachi)',
      rating: 5,
      comment: 'Rich saffron and genuine Sidr honey aroma. Very effective morning tonic.',
      createdAt: '2026-02-18',
      verifiedPurchase: true,
    },
  ],
  'aq-e-kabiduler': [
    {
      id: 'rev-seed-4',
      productId: 'aq-e-kabiduler',
      authorName: 'Salman Raza (Multan)',
      rating: 5,
      comment: 'Authentic copper-distilled Arq taste. Immediately cools liver heat and acidity.',
      createdAt: '2026-02-10',
      verifiedPurchase: true,
    },
  ],
};

export function loadCoupons(): CouponCode[] {
  try {
    const raw = localStorage.getItem(KEYS.COUPONS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as CouponCode[];
    }
  } catch {
    // ignore
  }
  return DEFAULT_COUPONS;
}

export function saveCoupons(coupons: CouponCode[]): void {
  try {
    localStorage.setItem(KEYS.COUPONS, JSON.stringify(coupons));
  } catch {
    // ignore
  }
}

export function validateAndApplyCoupon(
  rawCode: string,
  subtotal: number
): { valid: boolean; coupon?: CouponCode; discount: number; message: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, discount: 0, message: 'Enter a promo or coupon code.' };
  }
  const coupons = loadCoupons();
  const match = coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!match) {
    return {
      valid: false,
      discount: 0,
      message: 'Invalid or expired coupon code. Try HIKMAT10.',
    };
  }
  if (subtotal < match.minOrder) {
    return {
      valid: false,
      discount: 0,
      message: `Code ${match.code} requires minimum order of Rs. ${match.minOrder.toLocaleString()}.`,
    };
  }
  const discount =
    match.discountType === 'percent'
      ? Math.round((subtotal * match.value) / 100)
      : Math.min(subtotal, match.value);
  return {
    valid: true,
    coupon: match,
    discount,
    message:
      match.discountType === 'percent'
        ? `Code ${match.code} applied (${match.value}% off)!`
        : `Code ${match.code} applied (Rs. ${match.value.toLocaleString()} off)!`,
  };
}

export function loadProductReviews(productId: string): ProductReview[] {
  const seeded = DEFAULT_SEEDED_REVIEWS[productId] ?? [];
  try {
    const raw = localStorage.getItem(KEYS.REVIEWS);
    if (raw) {
      const parsed = JSON.parse(raw) as ProductReview[];
      if (Array.isArray(parsed)) {
        const userRevs = parsed.filter((r) => r.productId === productId);
        return [...userRevs, ...seeded];
      }
    }
  } catch {
    // ignore
  }
  return seeded;
}

export function saveProductReview(review: ProductReview): ProductReview[] {
  let existing: ProductReview[] = [];
  try {
    const raw = localStorage.getItem(KEYS.REVIEWS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) existing = parsed as ProductReview[];
    }
  } catch {
    // ignore
  }
  const nextAll = [review, ...existing];
  try {
    localStorage.setItem(KEYS.REVIEWS, JSON.stringify(nextAll));
  } catch {
    // ignore
  }
  return loadProductReviews(review.productId);
}

export function loadBundles(): BasketPackage[] {
  try {
    const raw = localStorage.getItem(KEYS.BUNDLES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as BasketPackage[];
      }
    }
  } catch {
    // ignore
  }
  return BASKET_PACKAGES;
}

export function saveBundles(bundles: BasketPackage[]): void {
  try {
    localStorage.setItem(KEYS.BUNDLES, JSON.stringify(bundles));
  } catch {
    // ignore
  }
}
