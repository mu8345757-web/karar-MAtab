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

export type InfoTopic = 'about' | 'contact' | 'policies' | 'faqs' | 'shipping';

export type AccountTab = 'profile' | 'orders' | 'addresses' | 'password';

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
  | { type: 'login' }
  | { type: 'signup' }
  | { type: 'account'; tab?: AccountTab }
  | { type: 'about' }
  | { type: 'contact' }
  | { type: 'info'; topic: InfoTopic };

export interface Product {
  id: string;
  title: string;
  subtitle: string;
  category: CategoryFilter;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  rating: number;
  reviewsCount: number;
  image: string;
  imageAlt: string;
  gallery?: string[];
  packSize: string;
  mizaj: string;
  dosage: string;
  usageInstructions?: string[];
  ingredients: string[];
  description: string;
  stockStatus?: 'in-stock' | 'low-stock' | 'upcoming';
  stockCount?: number;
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

export interface OrderReceipt {
  orderId: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  paymentMethod: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  createdAt: string;
  status?: 'Pending Backend Dispatch Sync' | 'Awaiting Confirmation';
}

export interface CustomerProfile {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  preferredMizaj: string;
  isSignedIn: boolean;
}

export interface CustomerAddress {
  id: string;
  label: 'Home' | 'Clinic / Office' | 'Family';
  recipientName: string;
  phone: string;
  city: string;
  streetAddress: string;
  isDefault: boolean;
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
