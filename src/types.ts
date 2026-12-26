export type CategoryFilter =
  | 'All'
  | 'Immunity'
  | 'Vitality'
  | 'Digestion'
  | 'Joint Care'
  | 'Raw Herbs'
  | 'Herbal Oils'
  | 'Cooling'
  | 'Dental';

export type NavSectionId =
  | 'home'
  | 'herbal-formulation'
  | 'jin-dantiyan'
  | 'cooling-tacchch'
  | 'dawaai-badi'
  | 'hakeem-qawwal'
  | 'blog';

export type InfoTopic =
  | 'about'
  | 'contact'
  | 'privacy'
  | 'returns'
  | 'policies'
  | 'faqs'
  | 'shipping';

export type AccountTab =
  | 'dashboard'
  | 'orders'
  | 'track'
  | 'invoices'
  | 'addresses'
  | 'profile'
  | 'password'
  | 'returns'
  | 'reorder'
  | 'admin';

export type PageRoute =
  | { type: 'home' }
  | {
      type: 'category';
      category: CategoryFilter;
      navId?: NavSectionId;
      title: string;
      subtitle: string;
    }
  | { type: 'product'; productId: string }
  | { type: 'basket-builder'; basketId?: string }
  | { type: 'blog'; articleId?: string }
  | { type: 'consultation' }
  | { type: 'checkout' }
  | { type: 'order-confirmation'; orderId?: string }
  | { type: 'track-order'; orderId?: string }
  | { type: 'login' }
  | { type: 'signup' }
  | { type: 'account'; tab?: AccountTab }
  | { type: 'admin' }
  | { type: 'about' }
  | { type: 'contact' }
  | { type: 'info'; topic: InfoTopic }
  | { type: 'wishlist' };

export interface ProductImageRecord {
  id?: string;
  imageUrl: string;
  storagePath?: string | null;
  altText: string;
  isMain: boolean;
  sortOrder: number;
}

export type ProductType = 'simple' | 'variable' | 'digital';

export interface ProductVariation {
  id: string;
  size?: string;
  color?: string;
  price?: number;
  stockCount: number;
  sku?: string;
}

export interface Product {
  id: string;
  title: string;
  subtitle: string;
  productType?: ProductType;
  category: CategoryFilter;
  categoryLabel: string;
  subcategory?: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  rating: number;
  reviewsCount: number;
  image: string;
  imageAlt: string;
  gallery?: string[];
  galleryImages?: ProductImageRecord[];
  videoUrls?: string[];
  variations?: ProductVariation[];
  sku?: string;
  barcode?: string;
  tags?: string[];
  relatedProductIds?: string[];
  isFeatured?: boolean;
  isDigital?: boolean;
  digitalDownloadUrl?: string;
  digitalFileName?: string;
  packSize: string;
  weightGrams?: number;
  mizaj: string;
  dosage: string;
  usageInstructions?: string[];
  ingredients: string[];
  description: string;
  stockStatus?: 'in-stock' | 'low-stock' | 'upcoming';
  stockCount?: number;
  minStockThreshold?: number;
  costPrice?: number;
  navTag?: NavSectionId;
  isUpcoming?: boolean;
  launchDate?: string;
}

export interface BasketPackage {
  id: string;
  title: string;
  badge: string;
  price: number;
  originalPrice: number;
  items: string[];
  image: string;
  imageAlt: string;
  category: CategoryFilter;
  description: string;
}

export interface HikmatArticle {
  id: string;
  title: string;
  category: string;
  readTime: string;
  author: string;
  excerpt: string;
  fullBody: string[];
  keyTakeaways: string[];
  recommendedProductIds: string[];
}

export interface CartItem {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  image?: string;
  packSize?: string;
}

export type PaymentGatewayId =
  | 'cod'
  | 'bank_transfer'
  | 'card'
  | 'paypal'
  | 'stripe'
  | 'jazzcash'
  | 'easypaisa'
  | 'international';

export type PaymentStatus =
  | 'pending'
  | 'awaiting_verification'
  | 'paid'
  | 'failed'
  | 'refunded';

export type InternationalCurrency = 'USD' | 'GBP' | 'EUR' | 'AED' | 'SAR';

export interface BillingInfo {
  name: string;
  phone: string;
  city: string;
  address: string;
}

export interface OrderReceipt {
  orderId: string;
  customerName: string;
  customerEmail?: string;
  userId?: string;
  phone: string;
  city: string;
  province?: string;
  country?: string;
  address: string;
  paymentMethod: string;
  paymentGateway?: PaymentGatewayId;
  paymentStatus?: PaymentStatus;
  paymentReference?: string;
  paymentCurrency?: string;
  convertedAmount?: number;
  items: CartItem[];
  subtotal: number;
  tax?: number;
  deliveryFee: number;
  shippingMethodType?: ShippingMethodType;
  shippingMethodName?: string;
  shippingZoneName?: string;
  pickupLocationId?: string;
  pickupLocationName?: string;
  totalWeightGrams?: number;
  trackingNumber?: string;
  courierName?: string;
  estimatedDeliveryDate?: string;
  estimatedDaysLabel?: string;
  shipmentEvents?: ShipmentEvent[];
  discount: number;
  couponCode?: string;
  orderNotes?: string;
  billingInfo?: BillingInfo;
  isGuest?: boolean;
  total: number;
  createdAt: string;
  status?:
    | 'Order Confirmed'
    | 'Processing'
    | 'Shipped'
    | 'Out for Delivery'
    | 'Delivered'
    | 'Cancelled'
    | 'pending'
    | 'processing'
    | 'shipped'
    | 'delivered'
    | 'cancelled'
    | 'Pending Backend Dispatch Sync'
    | 'Awaiting Confirmation'
    | string;
}

export interface CustomerProfile {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  preferredMizaj: string;
  isSignedIn: boolean;
  role?: 'customer' | 'admin';
  avatarUrl?: string;
  dateOfBirth?: string;
  gender?: 'Male' | 'Female' | 'Other' | 'Prefer not to say' | '';
  emailVerified?: boolean;
  pendingEmail?: string;
}

export interface CustomerAddress {
  id: string;
  label: 'Home' | 'Clinic / Office' | 'Family';
  recipientName: string;
  phone: string;
  country?: string;
  province?: string;
  city: string;
  postalCode?: string;
  streetAddress: string;
  isDefault: boolean;
  isDefaultShipping?: boolean;
  isDefaultBilling?: boolean;
}

export interface ContactInquiryPayload {
  fullName: string;
  email: string;
  phone: string;
  topic: string;
  orderRef?: string;
  message: string;
  preparedAt: string;
}

export interface CouponCode {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrder: number;
  active: boolean;
  description?: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  verifiedPurchase?: boolean;
}

export type ShippingMethodType =
  | 'flat_rate'
  | 'free_shipping'
  | 'local_pickup'
  | 'city_based'
  | 'weight_based';

export type DeliveryStatus =
  | 'Order Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface ShippingMethodConfig {
  id: ShippingMethodType;
  name: string;
  description: string;
  enabled: boolean;
  flatRateFee: number;
  freeShippingMinOrder: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  sortOrder: number;
}

export interface ShippingZone {
  id: string;
  name: string;
  countries: string[];
  provinces: string[];
  cities: string[];
  allowedMethods: ShippingMethodType[];
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  active: boolean;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface CityShippingRate {
  id: string;
  city: string;
  province: string;
  country: string;
  rate: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  active: boolean;
}

export interface WeightShippingTier {
  id: string;
  label: string;
  minWeightGrams: number;
  maxWeightGrams: number;
  rate: number;
  zoneId?: string;
  active: boolean;
}

export interface PickupLocation {
  id: string;
  name: string;
  city: string;
  province: string;
  country: string;
  address: string;
  phone: string;
  hours: string;
  active: boolean;
}

export interface ShipmentEvent {
  id: string;
  status: DeliveryStatus;
  location: string;
  description: string;
  timestamp: string;
  source?: 'system' | 'admin' | 'courier_api';
}

export interface ShipmentRecord {
  id: string;
  orderId: string;
  trackingNumber: string;
  courierName: string;
  shippingMethodType: ShippingMethodType;
  shippingMethodName: string;
  shippingZoneName: string;
  pickupLocationId?: string;
  pickupLocationName?: string;
  deliveryStatus: DeliveryStatus;
  shippingCost: number;
  totalWeightGrams: number;
  estimatedDeliveryDate: string;
  country: string;
  province: string;
  city: string;
  address: string;
  recipientName: string;
  recipientPhone: string;
  recipientEmail?: string;
  events: ShipmentEvent[];
  updatedAt: string;
  createdAt: string;
}

export interface ShippingConfig {
  methods: ShippingMethodConfig[];
  zones: ShippingZone[];
  cityRates: CityShippingRate[];
  weightTiers: WeightShippingTier[];
  pickupLocations: PickupLocation[];
  extraKgRate: number;
  defaultItemWeightGrams: number;
  updatedAt: string;
}

export interface CalculatedShippingOption {
  methodType: ShippingMethodType;
  name: string;
  description: string;
  cost: number;
  eligible: boolean;
  ineligibleReason?: string;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  estimatedDaysLabel: string;
  estimatedDeliveryDate: string;
  matchedZoneName: string;
  isFree: boolean;
  badge?: string;
  pickupLocations?: PickupLocation[];
}

export type ReturnStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Return Requested'
  | 'Product Received'
  | 'Refund Processing'
  | 'Refunded';

export type ReturnReason =
  | 'Damaged / Broken Seal'
  | 'Wrong Item Delivered'
  | 'Missing Item / Quantity'
  | 'Quality Concern'
  | 'Order Cancelled Before Dispatch'
  | 'Other';

export interface ReturnRequestItem {
  productId: string;
  title: string;
  packSize?: string;
  orderedQuantity: number;
  returnQuantity: number;
  unitPrice: number;
  refundAmount: number;
}

export interface ReturnStatusHistoryEntry {
  id: string;
  status: ReturnStatus;
  note: string;
  changedBy: string;
  timestamp: string;
}

export interface ReturnRequest {
  id: string;
  requestNumber: string;
  orderId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  items: ReturnRequestItem[];
  reason: ReturnReason;
  description: string;
  supportingImages: string[];
  status: ReturnStatus;
  requestedRefundAmount: number;
  refundConfirmed: boolean;
  refundProcessedAt?: string;
  adminNotes?: string;
  adminResponse?: string;
  history: ReturnStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface ReturnPolicyConfig {
  returnWindowDays: number;
  allowPartialReturns: boolean;
  requireDescription: boolean;
  requireRefundConfirmation: boolean;
  enabled: boolean;
  updatedAt: string;
}

export interface InvoiceRecord {
  invoiceNumber: string;
  orderId: string;
  invoiceDate: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  billingAddress: BillingInfo;
  shippingAddress: {
    name: string;
    phone: string;
    address: string;
    city: string;
    province?: string;
    country?: string;
  };
  items: CartItem[];
  subtotal: number;
  shippingCharges: number;
  discount: number;
  tax: number;
  grandTotal: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
}

export interface ReorderResult {
  addedItems: { item: CartItem; oldPrice: number; currentPrice: number; quantityAdded: number; quantityCapped: boolean }[];
  skippedItems: { title: string; reason: string }[];
  priceChangedCount: number;
}

export type AdminSectionId =
  | 'overview'
  | 'analytics'
  | 'orders'
  | 'products'
  | 'categories'
  | 'customers'
  | 'inventory'
  | 'low-stock'
  | 'reports'
  | 'best-sellers'
  | 'returns'
  | 'shipping'
  | 'advanced-2026'
  | 'settings'
  | 'bundles'
  | 'coupons';

export type DateRangePreset = 'today' | '7d' | '30d' | '90d' | '12m' | 'all' | 'custom';
export type ReportGranularity = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface AdminSettings {
  storeName: string;
  contactEmail: string;
  contactPhone: string;
  currency: string;
  defaultLowStockThreshold: number;
  taxRatePercent: number;
  enableDarkModeDefault: boolean;
  updatedAt: string;
}

export type CustomerAccountStatus = 'active' | 'suspended' | 'blocked';

export interface AdminManagedCustomer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  accountStatus: CustomerAccountStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminActivityLog {
  id: string;
  actorEmail: string;
  action: string;
  entityType:
    | 'order'
    | 'product'
    | 'inventory'
    | 'customer'
    | 'refund'
    | 'shipping'
    | 'settings'
    | 'category'
    | 'report';
  entityId: string;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}


