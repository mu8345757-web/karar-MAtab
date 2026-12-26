import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ArrowLeftRight, CheckCircle2, Crown, Globe, Mic, ShoppingBag, Store } from 'lucide-react';
import { AIRecommendationsStrip } from './components/AIRecommendationsStrip';
import { AdminProductGalleryManager } from './components/AdminProductGalleryManager';
import { CategoryStrip } from './components/CategoryStrip';
import { CompareProductsModal } from './components/CompareProductsModal';
import { CustomBasketSection } from './components/CustomBasketSection';
import { DealsSection } from './components/DealsSection';
import { ExpressCheckoutModal } from './components/ExpressCheckoutModal';
import { FloatingAiAssistant } from './components/FloatingAiAssistant';
import { FloatingLiveChat } from './components/FloatingLiveChat';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MembershipSubscriptionsModal } from './components/MembershipSubscriptionsModal';
import { MiniCartDrawer } from './components/MiniCartDrawer';
import { NaturalRemediesSection } from './components/NaturalRemediesSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PageBanner } from './components/PageBanner';
import { ProductCatalogSection } from './components/ProductCatalogSection';
import { RecentlyViewedSection } from './components/RecentlyViewedSection';
import { ResilientImage } from './components/ResilientImage';
import { SmartVoiceSearchModal } from './components/SmartVoiceSearchModal';
import { SplashScreen } from './components/SplashScreen';
import { TrustAndSaverSection } from './components/TrustAndSaverSection';
import { VendorPortalModal } from './components/VendorPortalModal';
import {
  DEFAULT_CURRENCY_RATES,
  getTextDirection,
  type SupportedCurrency,
  type SupportedLanguage,
} from './services/advanced2026Math';
import {
  loadCurrencyRates,
  loadSelectedCurrency,
  loadSelectedLanguage,
  recordProductView,
  saveSelectedCurrency,
  saveSelectedLanguage,
} from './services/advanced2026Service';
import { ALL_PRODUCTS, HEALTH_CATEGORIES } from './data/catalog';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { BasketBuilderPage } from './pages/BasketBuilderPage';
import { BlogPage } from './pages/BlogPage';
import { CategoryCollectionPage } from './pages/CategoryCollectionPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ConsultationPage } from './pages/ConsultationPage';
import { ContactPage } from './pages/ContactPage';
import { InfoPage } from './pages/InfoPage';
import { LoginPage } from './pages/LoginPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { SignupPage } from './pages/SignupPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { getSupabaseClient } from './lib/supabase';
import {
  DEFAULT_ADMIN_EMAIL,
  addAddressToSupabase,
  deleteAddressFromSupabase,
  deleteProductFromSupabase,
  fetchCustomerAccountData,
  fetchProductGalleriesFromSupabase,
  markAbandonedCartRecoveredInSupabase,
  saveCustomerProfileToSupabase,
  saveProductToSupabase,
  setDefaultAddressInSupabase,
  signOutWithSupabase,
  syncAbandonedCartToSupabase,
  updateAddressInSupabase,
  updateOrderStatusInSupabase,
} from './services/api';
import {
  generateTrackingNumber,
  upsertShipmentForOrder,
} from './services/shippingService';
import { loadBundles, saveBundles } from './services/storeExtras';
import {
  AccountTab,
  BasketPackage,
  CartItem,
  CategoryFilter,
  CustomerAddress,
  CustomerProfile,
  InfoTopic,
  NavSectionId,
  OrderReceipt,
  PageRoute,
  Product,
  ProductImageRecord,
} from './types';

const STORAGE_KEYS = {
  CART: 'karar_matab_cart_v1',
  ORDERS: 'karar_matab_orders_v1',
  NOTIFIED: 'karar_matab_notified_v1',
  PROFILE: 'karar_matab_profile_v1',
  ADDRESSES: 'karar_matab_addresses_v1',
  AUTH_UID: 'karar_matab_auth_uid_v1',
};

const DEFAULT_PROFILE: CustomerProfile = {
  fullName: '',
  email: '',
  phone: '',
  city: 'Lahore',
  preferredMizaj: 'Balanced / Moderation',
  isSignedIn: false,
};

const NAV_PAGE_META: Record<
  Exclude<NavSectionId, 'home' | 'blog'>,
  { title: string; subtitle: string; category: CategoryFilter }
> = {
  'herbal-formulation': {
    title: 'Herbal Formulation (POT)',
    subtitle: 'Classical Unani pot formulations, raw herbs, and botanical extracts',
    category: 'All',
  },
  'jin-dantiyan': {
    title: 'Jin Dantiyan (NEW)',
    subtitle: 'Traditional Unani oral, gum, and restorative herbal care',
    category: 'Dental',
  },
  'cooling-tacchch': {
    title: 'Cooling Tacchch (URAD TUKRE)',
    subtitle: 'Cooling Unani formulations, Arqiyat, and stomach-soothing remedies',
    category: 'Digestion',
  },
  'dawaai-badi': {
    title: 'Dawaai Badi (NEW)',
    subtitle: 'Targeted joint, muscle, and wind-balancing Unani remedies',
    category: 'Joint Care',
  },
  'hakeem-qawwal': {
    title: 'Hakeem Qawwal (SPECIAL)',
    subtitle: 'Royal Shahi Majoon and signature vitality formulations',
    category: 'Vitality',
  },
};

function routeToHash(route: PageRoute): string {
  switch (route.type) {
    case 'home':
      return '#/';
    case 'product':
      return `#/product/${encodeURIComponent(route.productId)}`;
    case 'category':
      return `#/category/${encodeURIComponent(route.navId ?? route.category)}`;
    case 'basket-builder':
      return route.basketId
        ? `#/basket/${encodeURIComponent(route.basketId)}`
        : '#/basket';
    case 'blog':
      return '#/blog';
    case 'consultation':
      return '#/consultation';
    case 'checkout':
      return '#/checkout';
    case 'order-confirmation':
      return route.orderId
        ? `#/order-confirmation/${encodeURIComponent(route.orderId)}`
        : '#/order-confirmation';
    case 'track-order':
      return route.orderId
        ? `#/track-order/${encodeURIComponent(route.orderId)}`
        : '#/track-order';
    case 'login':
      return '#/login';
    case 'signup':
      return '#/signup';
    case 'account':
      return route.tab && route.tab !== 'profile'
        ? `#/account/${encodeURIComponent(route.tab)}`
        : '#/account';
    case 'admin':
      return '#/admin';
    case 'about':
      return '#/about';
    case 'contact':
      return '#/contact';
    case 'info':
      return `#/info/${route.topic}`;
    case 'wishlist':
      return '#/wishlist';
  }
}

function parseHashToRoute(hash: string): PageRoute {
  const clean = hash.replace(/^#\/?/, '');
  if (!clean) return { type: 'home' };
  const [segment, param] = clean.split('/');

  if (segment === 'product' && param) {
    return { type: 'product', productId: decodeURIComponent(param) };
  }
  if (segment === 'category' && param) {
    const decoded = decodeURIComponent(param);
    if (decoded in NAV_PAGE_META) {
      const navId = decoded as Exclude<NavSectionId, 'home' | 'blog'>;
      const meta = NAV_PAGE_META[navId];
      return {
        type: 'category',
        category: meta.category,
        navId,
        title: meta.title,
        subtitle: meta.subtitle,
      };
    }
    const cat = decoded as CategoryFilter;
    const catMeta = HEALTH_CATEGORIES.find((c) => c.filterCategory === cat);
    return {
      type: 'category',
      category: cat,
      title: catMeta?.title ?? (cat === 'All' ? 'All Herbal Remedies' : cat),
      subtitle:
        catMeta?.subtitle ?? 'Authentic Tibb-e-Unani formulations for daily health',
    };
  }
  if (segment === 'basket') {
    return {
      type: 'basket-builder',
      basketId: param ? decodeURIComponent(param) : undefined,
    };
  }
  if (segment === 'blog') return { type: 'blog' };
  if (segment === 'consultation') return { type: 'consultation' };
  if (segment === 'checkout') return { type: 'checkout' };
  if (segment === 'order-confirmation') {
    return {
      type: 'order-confirmation',
      orderId: param ? decodeURIComponent(param) : undefined,
    };
  }
  if (segment === 'track-order') {
    return {
      type: 'track-order',
      orderId: param ? decodeURIComponent(param) : undefined,
    };
  }
  if (segment === 'login') return { type: 'login' };
  if (segment === 'signup') return { type: 'signup' };
  if (segment === 'account') {
    const validTabs: AccountTab[] = [
      'profile',
      'orders',
      'addresses',
      'password',
      'admin',
    ];
    const parsedTab =
      param && validTabs.includes(param as AccountTab)
        ? (param as AccountTab)
        : 'profile';
    return { type: 'account', tab: parsedTab };
  }
  if (segment === 'admin') return { type: 'admin' };
  if (segment === 'about') return { type: 'about' };
  if (segment === 'contact') return { type: 'contact' };
  if (segment === 'wishlist') return { type: 'wishlist' };
  if (segment === 'info' && param) {
    if (param === 'about') return { type: 'about' };
    if (param === 'contact') return { type: 'contact' };
    return { type: 'info', topic: param as InfoTopic };
  }
  return { type: 'home' };
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [route, setRoute] = useState<PageRoute>(() =>
    parseHashToRoute(window.location.hash)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [language, setLanguage] = useState<'en' | 'ur'>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_lang_v1');
      return saved === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('karar_matab_lang_v1', language);
    } catch {
      // ignore
    }
  }, [language]);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('karar_matab_dark_v1') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('karar_matab_dark_v1', String(isDarkMode));
    } catch {
      // ignore
    }
    if (route.type !== 'admin' && isDarkMode) {
      document.documentElement.classList.add('km-dark');
    } else {
      document.documentElement.classList.remove('km-dark');
    }
  }, [isDarkMode, route.type]);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('karar_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('karar_wishlist', JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds]);

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    showToast('Wishlist Updated', 'Saved to your favorite remedies');
  };

  const [isMiniCartOpen, setIsMiniCartOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isSmartSearchOpen, setIsSmartSearchOpen] = useState(false);
  const [isMembershipOpen, setIsMembershipOpen] = useState(false);
  const [isVendorPortalOpen, setIsVendorPortalOpen] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrency>(() => loadSelectedCurrency());
  const [advLanguage, setAdvLanguage] = useState<SupportedLanguage>(() => loadSelectedLanguage());
  const currencyRates = useMemo(() => loadCurrencyRates() || DEFAULT_CURRENCY_RATES, [isSmartSearchOpen, route.type]);

  useEffect(() => {
    document.documentElement.dir = getTextDirection(advLanguage);
    document.documentElement.lang = advLanguage;
  }, [advLanguage]);

  useEffect(() => {
    if (route.type === 'product') {
      recordProductView(route.productId);
    }
  }, [route]);

  const [savedForLater, setSavedForLater] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('karar_saved_for_later');
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('karar_saved_for_later', JSON.stringify(savedForLater));
    } catch {}
  }, [savedForLater]);

  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('karar_compare_ids');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('karar_compare_ids', JSON.stringify(compareIds));
    } catch {}
  }, [compareIds]);

  const toggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        showToast('Removed from Compare', 'Updated comparison list');
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 4) {
        showToast('Compare Limit Reached', 'Maximum 4 products can be compared');
        return prev;
      }
      showToast('Added to Compare', `${prev.length + 1}/4 selected`);
      return [...prev, productId];
    });
  };

  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('karar_recently_viewed');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        'karar_recently_viewed',
        JSON.stringify(recentlyViewedIds)
      );
    } catch {}
  }, [recentlyViewedIds]);

  const [abandonedCartSnapshot, setAbandonedCartSnapshot] = useState<CartItem[]>(
    () => {
      try {
        const raw = localStorage.getItem('karar_abandoned_cart_v1');
        if (!raw) return [];
        const parsed = JSON.parse(raw) as { items?: CartItem[] };
        return Array.isArray(parsed?.items) ? parsed.items : [];
      } catch {
        return [];
      }
    }
  );

  const [expressCheckoutItems, setExpressCheckoutItems] = useState<
    CartItem[] | null
  >(null);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(() => {
    try {
      const raw = localStorage.getItem('karar_matab_custom_catalog_v2');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((p: Product) => {
            const base = ALL_PRODUCTS.find((b) => b.id === p.id);
            const orig = p.originalPrice || base?.originalPrice;
            const price = p.price || base?.price || 1000;
            const discount =
              orig && orig > price
                ? Math.round(((orig - price) / orig) * 100)
                : p.discountPercent || base?.discountPercent;
            return {
              ...p,
              originalPrice: orig && orig > price ? orig : p.originalPrice,
              discountPercent: discount,
            };
          });
        }
      }
    } catch {
      // fallback
    }
    return ALL_PRODUCTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        'karar_matab_custom_catalog_v2',
        JSON.stringify(catalogProducts)
      );
    } catch {
      // ignore
    }
  }, [catalogProducts]);

  const [bundles, setBundles] = useState<BasketPackage[]>(() => loadBundles());
  const handleUpdateBundles = (next: BasketPackage[]) => {
    setBundles(next);
    saveBundles(next);
  };

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CART);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<OrderReceipt[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ORDERS);
      return raw ? (JSON.parse(raw) as OrderReceipt[]) : [];
    } catch {
      return [];
    }
  });

  const [profile, setProfile] = useState<CustomerProfile>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
      return raw ? { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as CustomerProfile) } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });

  const [addresses, setAddresses] = useState<CustomerAddress[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ADDRESSES);
      return raw ? (JSON.parse(raw) as CustomerAddress[]) : [];
    } catch {
      return [];
    }
  });

  const [notifiedIds, setNotifiedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.NOTIFIED);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [authUserId, setAuthUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.AUTH_UID) || null;
    } catch {
      return null;
    }
  });
  const [authHydrated, setAuthHydrated] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] =
    useState(false);

  const isAuthenticated = Boolean(profile.isSignedIn && authUserId);

  useEffect(() => {
    try {
      if (authUserId) {
        localStorage.setItem(STORAGE_KEYS.AUTH_UID, authUserId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.AUTH_UID);
      }
    } catch {
      // ignore
    }
  }, [authUserId]);

  useEffect(() => {
    if (
      authHydrated &&
      isAuthenticated &&
      (route.type === 'login' || route.type === 'signup')
    ) {
      if (pendingCheckoutAfterAuth) {
        setPendingCheckoutAfterAuth(false);
        navigate({ type: 'checkout' });
      } else {
        navigate({ type: 'account', tab: 'profile' });
      }
    }
  }, [authHydrated, isAuthenticated, route.type, pendingCheckoutAfterAuth]);

  const [toast, setToast] = useState<{
    title: string;
    subtitle: string;
    visible: boolean;
  }>({ title: '', subtitle: '', visible: false });
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    const hydrateUserData = async (uid: string, fallbackEmail?: string) => {
      const data = await fetchCustomerAccountData(uid);
      if (!active) return;
      if (data.profile) {
        setProfile(data.profile);
      } else if (fallbackEmail) {
        setProfile((prev) => ({
          ...prev,
          email: fallbackEmail,
          isSignedIn: true,
        }));
      }
      setAddresses(data.addresses);
      if (data.orders.length > 0) {
        const emailForTag =
          (data.profile?.email || fallbackEmail || '').trim().toLowerCase() ||
          undefined;
        setOrders((prev) => {
          const map = new Map<string, OrderReceipt>();
          prev.forEach((o) => map.set(o.orderId, o));
          data.orders.forEach((o) => {
            const existing = map.get(o.orderId);
            map.set(o.orderId, {
              ...o,
              userId: o.userId || uid,
              customerEmail:
                o.customerEmail || emailForTag || existing?.customerEmail,
            });
          });
          const merged = Array.from(map.values());
          try {
            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(merged));
          } catch {
            // ignore
          }
          return merged;
        });
      }
    };

    const isLocalAdminSession = () => {
      try {
        return localStorage.getItem(STORAGE_KEYS.AUTH_UID) === 'admin-ra2826572';
      } catch {
        return false;
      }
    };

    void getSupabaseClient().then((client) => {
      if (!active) return;
      if (!client) {
        setAuthHydrated(true);
        return;
      }

      void client.auth.getSession().then(({ data }) => {
        if (!active) return;
        const user = data.session?.user;
        if (user) {
          setAuthUserId(user.id);
          setProfile((prev) =>
            prev.isSignedIn && prev.email
              ? prev
              : { ...prev, email: user.email ?? prev.email, isSignedIn: true }
          );
          void hydrateUserData(user.id, user.email ?? undefined);
        } else if (!isLocalAdminSession()) {
          setAuthUserId(null);
          setProfile((prev) =>
            prev.isSignedIn ? { ...prev, isSignedIn: false } : prev
          );
        }
        setAuthHydrated(true);
      });

      const { data: listener } = client.auth.onAuthStateChange(
        (event, session) => {
          if (!active) return;
          const user = session?.user;
          if (event === 'PASSWORD_RECOVERY') {
            setIsPasswordRecovery(true);
            setRoute({ type: 'account', tab: 'password' });
            window.location.hash = '#/account/password';
          }
          if (user) {
            setAuthUserId(user.id);
            setProfile((prev) =>
              prev.isSignedIn && prev.email
                ? prev
                : { ...prev, email: user.email ?? prev.email, isSignedIn: true }
            );
            void hydrateUserData(user.id, user.email ?? undefined);
          } else if (event === 'SIGNED_OUT' && !isLocalAdminSession()) {
            setIsPasswordRecovery(false);
            setAuthUserId(null);
            setProfile((prev) =>
              prev.isSignedIn ? { ...prev, isSignedIn: false } : prev
            );
          }
        }
      );

      unsubscribe = () => listener.subscription.unsubscribe();
    });

    void fetchProductGalleriesFromSupabase().then((remoteMap) => {
      if (!active || Object.keys(remoteMap).length === 0) return;
      setCatalogProducts((prev) =>
        prev.map((prod) => {
          const remote = remoteMap[prod.id];
          if (!remote || remote.images.length === 0) return prod;
          const mainRec =
            remote.images.find((r) => r.isMain) ?? remote.images[0];
          return {
            ...prod,
            image: remote.mainUrl || mainRec.imageUrl || prod.image,
            imageAlt: mainRec.altText || prod.imageAlt,
            gallery: remote.images.map((r) => r.imageUrl),
            galleryImages: remote.images.map((r, idx) => ({
              ...r,
              altText: r.altText || `${prod.title} View ${idx + 1}`,
            })),
          };
        })
      );
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashToRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFIED, JSON.stringify(notifiedIds));
    } catch {
      // ignore
    }
  }, [notifiedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ADDRESSES, JSON.stringify(addresses));
    } catch {
      // ignore
    }
  }, [addresses]);

  const navigate = (nextRoute: PageRoute) => {
    setRoute(nextRoute);
    const nextHash = routeToHash(nextRoute);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (title: string, subtitle: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ title, subtitle, visible: true });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3500);
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const addToCart = (
    item: {
      id: string;
      title: string;
      price: number;
      originalPrice?: number;
      image?: string;
      packSize?: string;
    },
    quantity = 1
  ) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      const next = existing
        ? prev.map((c) =>
            c.id === item.id ? { ...c, quantity: c.quantity + quantity } : c
          )
        : [
            ...prev,
            {
              id: item.id,
              title: item.title,
              price: item.price,
              originalPrice: item.originalPrice,
              quantity,
              image: item.image,
              packSize: item.packSize,
            },
          ];

      const nextCount = next.reduce((s, c) => s + c.quantity, 0);
      const nextTotal = next.reduce((s, c) => s + c.price * c.quantity, 0);
      showToast(
        `${item.title} added to basket!`,
        `Cart: ${nextCount} item${nextCount === 1 ? '' : 's'} • Rs. ${nextTotal.toLocaleString()}`
      );
      return next;
    });
  };

  const updateCartQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const saveItemForLater = (id: string) => {
    const target = cart.find((item) => item.id === id);
    if (!target) return;
    setCart((prev) => prev.filter((item) => item.id !== id));
    setSavedForLater((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return [target, ...filtered];
    });
    showToast('Saved for Later', `${target.title} moved out of cart`);
  };

  const moveSavedItemToCart = (id: string) => {
    const target = savedForLater.find((item) => item.id === id);
    if (!target) return;
    setSavedForLater((prev) => prev.filter((item) => item.id !== id));
    addToCart(target, target.quantity || 1);
  };

  const removeSavedItem = (id: string) => {
    setSavedForLater((prev) => prev.filter((item) => item.id !== id));
  };

  const restoreAbandonedCart = () => {
    if (abandonedCartSnapshot.length === 0) return;
    setCart(abandonedCartSnapshot);
    setAbandonedCartSnapshot([]);
    try {
      localStorage.removeItem('karar_abandoned_cart_v1');
    } catch {}
    showToast('Cart Restored', 'Your saved items are back in your basket');
  };

  const dismissAbandonedCart = () => {
    setAbandonedCartSnapshot([]);
    try {
      localStorage.removeItem('karar_abandoned_cart_v1');
    } catch {}
  };

  // Abandoned cart snapshot + debounced Supabase sync
  useEffect(() => {
    if (cart.length > 0) {
      try {
        localStorage.setItem(
          'karar_abandoned_cart_v1',
          JSON.stringify({
            items: cart,
            updatedAt: Date.now(),
          })
        );
      } catch {}
    }

    const timer = window.setTimeout(() => {
      if (authUserId && profile.isSignedIn && profile.email) {
        void syncAbandonedCartToSupabase({
          userId: authUserId,
          email: profile.email,
          items: cart,
        });
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [cart, authUserId, profile.isSignedIn, profile.email]);

  const handleSelectNav = (nav: NavSectionId) => {
    if (nav === 'home') {
      navigate({ type: 'home' });
      return;
    }
    if (nav === 'blog') {
      navigate({ type: 'blog' });
      return;
    }
    const meta = NAV_PAGE_META[nav];
    navigate({
      type: 'category',
      category: meta.category,
      navId: nav,
      title: meta.title,
      subtitle: meta.subtitle,
    });
  };

  const handleSelectCategory = (cat: CategoryFilter) => {
    const catMeta = HEALTH_CATEGORIES.find((c) => c.filterCategory === cat);
    navigate({
      type: 'category',
      category: cat,
      title: catMeta?.title ?? (cat === 'All' ? 'All Herbal Remedies' : cat),
      subtitle:
        catMeta?.subtitle ?? 'Targeted Tibb-e-Unani herbal formulations',
    });
  };

  const handleOpenProduct = (productId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(
        0,
        8
      );
      return next;
    });
    navigate({ type: 'product', productId });
  };

  const handleToggleNotify = (product: Product) => {
    setNotifiedIds((prev) => {
      const exists = prev.includes(product.id);
      if (exists) {
        showToast('Launch alert removed', product.title);
        return prev.filter((id) => id !== product.id);
      }
      showToast(
        'Launch alert registered!',
        `${product.title} (${product.launchDate ?? 'Upcoming Batch'})`
      );
      return [...prev, product.id];
    });
  };

  const activeNavForHeader: NavSectionId =
    route.type === 'home'
      ? 'home'
      : route.type === 'blog'
        ? 'blog'
        : route.type === 'category' && route.navId
          ? route.navId
          : 'cooling-tacchch';

  const currentProduct =
    route.type === 'product'
      ? catalogProducts.find((p) => p.id === route.productId) ??
        catalogProducts[0]
      : null;

  const handleSaveProductGallery = (
    productId: string,
    savedImages: ProductImageRecord[]
  ) => {
    const mainImg =
      savedImages.find((img) => img.isMain) ?? savedImages[0];
    setCatalogProducts((prev) =>
      prev.map((prod) =>
        prod.id === productId
          ? {
              ...prod,
              image: mainImg?.imageUrl ?? prod.image,
              imageAlt: mainImg?.altText || prod.imageAlt,
              gallery: savedImages.map((img) => img.imageUrl),
              galleryImages: savedImages,
            }
          : prod
      )
    );
    showToast(
      'Gallery Published',
      'Updated product photos across Karar Matab storefront'
    );
  };

  const handleUpdateProduct = async (updated: Product) => {
    setCatalogProducts((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    showToast('Catalog Updated', `${updated.title} saved to live storefront`);
    await saveProductToSupabase(updated);
  };

  const handleAddNewProduct = async (newProd: Product) => {
    setCatalogProducts((prev) => [newProd, ...prev]);
    showToast('Product Created', `${newProd.title} published to live catalog`);
    await saveProductToSupabase(newProd);
  };

  const handleDeleteProduct = async (productId: string) => {
    setCatalogProducts((prev) => {
      const remaining = prev.filter((p) => p.id !== productId);
      try {
        localStorage.setItem(
          'karar_matab_custom_catalog_v2',
          JSON.stringify(remaining)
        );
      } catch {
        // ignore
      }
      return remaining;
    });
    showToast('Product Removed', 'Removed from store catalog and live website');
    await deleteProductFromSupabase(productId);
  };

  const handleRefreshSale = async () => {
    const refreshed = ALL_PRODUCTS.map((base) => {
      const existing = catalogProducts.find((p) => p.id === base.id);
      const origPrice = existing?.originalPrice || base.originalPrice;
      const price = existing?.price || base.price;
      const discount =
        origPrice && origPrice > price
          ? Math.round(((origPrice - price) / origPrice) * 100)
          : existing?.discountPercent || base.discountPercent;

      if (!existing) {
        return {
          ...base,
          price,
          originalPrice: origPrice && origPrice > price ? origPrice : undefined,
          discountPercent: discount,
        };
      }

      return {
        ...base,
        image: existing.image || base.image,
        imageAlt: existing.imageAlt || base.imageAlt,
        gallery: existing.gallery || base.gallery,
        galleryImages: existing.galleryImages || base.galleryImages,
        stockStatus: existing.stockStatus || base.stockStatus,
        stockCount: existing.stockCount || base.stockCount,
        price,
        originalPrice: origPrice && origPrice > price ? origPrice : undefined,
        discountPercent: discount,
      };
    });

    const customNewProducts = catalogProducts.filter(
      (p) => !ALL_PRODUCTS.some((base) => base.id === p.id)
    );

    const fullCatalog = [...customNewProducts, ...refreshed];
    setCatalogProducts(fullCatalog);

    try {
      localStorage.setItem(
        'karar_matab_custom_catalog_v2',
        JSON.stringify(fullCatalog)
      );
    } catch {
      // ignore
    }

    try {
      const remoteMap = await fetchProductGalleriesFromSupabase();
      if (Object.keys(remoteMap).length > 0) {
        setCatalogProducts((prev) =>
          prev.map((prod) => {
            const remote = remoteMap[prod.id];
            if (!remote || remote.images.length === 0) return prod;
            const mainRec =
              remote.images.find((r) => r.isMain) ?? remote.images[0];
            return {
              ...prod,
              image: remote.mainUrl || mainRec.imageUrl || prod.image,
              imageAlt: mainRec.altText || prod.imageAlt,
              gallery: remote.images.map((r) => r.imageUrl),
              galleryImages: remote.images.map((r, idx) => ({
                ...r,
                altText: r.altText || `${prod.title} View ${idx + 1}`,
              })),
            };
          })
        );
      }
    } catch {
      // ignore
    }

    showToast(
      'Sale & Catalog Refreshed!',
      'Active discounts, promotional deals, and store pricing updated'
    );
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status?: OrderReceipt['status']
  ) => {
    const finalStatus = status || 'processing';
    setOrders((prev) => {
      const updated = prev.map((o) =>
        o.orderId === orderId ? { ...o, status: finalStatus } : o
      );
      try {
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
    showToast('Order Status Updated', `Order #${orderId} marked as ${finalStatus}`);
    await updateOrderStatusInSupabase(orderId, finalStatus);
  };

  const handleRefreshProfileRole = async () => {
    if (!authUserId) return;
    const data = await fetchCustomerAccountData(authUserId);
    if (data.profile) {
      setProfile(data.profile);
    }
  };

  const defaultAddress =
    addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;

  const normalizedUserEmail = profile.isSignedIn
    ? profile.email.trim().toLowerCase()
    : '';

  const userOrders = useMemo(() => {
    if (!normalizedUserEmail && !authUserId) {
      return [];
    }
    return orders.filter((ord) => {
      const orderEmail = (ord.customerEmail ?? '').trim().toLowerCase();
      if (normalizedUserEmail && orderEmail) {
        return orderEmail === normalizedUserEmail;
      }
      if (authUserId && ord.userId) {
        return ord.userId === authUserId;
      }
      return false;
    });
  }, [orders, normalizedUserEmail, authUserId]);

  const confirmedOrder =
    route.type === 'order-confirmation'
      ? (route.orderId
          ? userOrders.find((o) => o.orderId === route.orderId) ??
            userOrders[0] ??
            null
          : userOrders[0] ?? null)
      : null;

  const handleAddAddress = async (addr: Omit<CustomerAddress, 'id'>) => {
    if (authUserId) {
      const res = await addAddressToSupabase(authUserId, addr);
      if (res.data) {
        const saved = res.data;
        setAddresses((prev) => {
          const base = saved.isDefault
            ? prev.map((a) => ({ ...a, isDefault: false }))
            : prev;
          return [saved, ...base];
        });
        showToast('Address Saved', `${addr.label} • ${addr.city}`);
        return;
      }
    }

    const newId = `addr-${Date.now()}`;
    setAddresses((prev) => {
      const base = addr.isDefault
        ? prev.map((a) => ({ ...a, isDefault: false }))
        : prev;
      return [{ ...addr, id: newId }, ...base];
    });
    showToast('Address Saved', `${addr.label} • ${addr.city}`);
  };

  const handleDeleteAddress = async (id: string) => {
    if (authUserId) {
      await deleteAddressFromSupabase(authUserId, id);
    }
    setAddresses((prev) => {
      const remaining = prev.filter((a) => a.id !== id);
      if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
        remaining[0] = { ...remaining[0], isDefault: true };
      }
      return remaining;
    });
    showToast('Address Removed', 'Updated saved address list');
  };

  const handleSetDefaultAddress = async (id: string) => {
    if (authUserId) {
      await setDefaultAddressInSupabase(authUserId, id);
    }
    setAddresses((prev) =>
      prev.map((a) => ({
        ...a,
        isDefault: a.id === id,
        isDefaultShipping: a.id === id,
      }))
    );
    showToast('Default Shipping Address Updated', 'Ready for faster checkout');
  };

  const handleSetDefaultBillingAddress = (id: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({
        ...a,
        isDefaultBilling: a.id === id,
      }))
    );
    showToast('Default Billing Address Updated', 'Applied to future invoices');
  };

  const handleUpdateAddress = async (
    id: string,
    addr: Omit<CustomerAddress, 'id'>
  ) => {
    if (authUserId) {
      const res = await updateAddressInSupabase(authUserId, id, addr);
      if (res.error) {
        console.warn('Supabase address update fallback to local:', res.error);
      }
    }
    const wantsDefaultShipping = addr.isDefault || Boolean(addr.isDefaultShipping);
    const wantsDefaultBilling = Boolean(addr.isDefaultBilling);
    setAddresses((prev) =>
      prev.map((a) => {
        if (a.id === id) {
          return {
            ...addr,
            id,
            isDefault: wantsDefaultShipping,
            isDefaultShipping: wantsDefaultShipping,
            isDefaultBilling: wantsDefaultBilling,
          };
        }
        return {
          ...a,
          isDefault: wantsDefaultShipping ? false : a.isDefault,
          isDefaultShipping: wantsDefaultShipping ? false : a.isDefaultShipping,
          isDefaultBilling: wantsDefaultBilling ? false : a.isDefaultBilling,
        };
      })
    );
    showToast('Address Updated', `${addr.label} • ${addr.city}`);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-[#101f16] animate-km-fade">
        {showSplash ? <SplashScreen onFinished={() => setShowSplash(false)} /> : null}

      {route.type !== 'admin' ? (
        <Header
          products={catalogProducts}
          activeNav={activeNavForHeader}
          onSelectNav={handleSelectNav}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSubmitSearch={(query) => {
            navigate({
              type: 'category',
              category: 'All',
              title: query.trim()
                ? `Search Results for "${query.trim()}"`
                : 'All Herbal Remedies',
              subtitle: 'Matching classical Unani formulations',
            });
          }}
          onOpenProduct={handleOpenProduct}
          cartCount={cartCount}
          onOpenCartPage={() => setIsMiniCartOpen(true)}
          wishlistCount={wishlistIds.length}
          onOpenWishlist={() => navigate({ type: 'wishlist' })}
          onOpenConsultPage={() => navigate({ type: 'consultation' })}
          onOpenBasketBuilder={() => navigate({ type: 'basket-builder' })}
          isSignedIn={isAuthenticated}
          customerName={profile.fullName}
          onOpenLogin={() => navigate({ type: 'login' })}
          onOpenAccount={() => navigate({ type: 'account', tab: 'profile' })}
          language={language}
          onChangeLanguage={setLanguage}
          onOpenTrackOrders={() => navigate({ type: 'track-order' })}
          onOpenCustomerCare={() => navigate({ type: 'contact' })}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
        />
      ) : null}

      <OfflineIndicator language={language} />

      <main className="w-full flex-1 flex flex-col">
        {route.type === 'wishlist' ? (
          <div className="max-w-4xl mx-auto px-4 py-8 w-full">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-extrabold text-[#054223]">
                {language === 'ur' ? 'آپ کی پسندیدہ دوائیں (وِش لسٹ)' : 'My Favorite Remedies (Wishlist)'}
              </h1>
              <button
                type="button"
                onClick={() => navigate({ type: 'home' })}
                className="text-xs font-bold text-[#054223] hover:underline"
              >
                {language === 'ur' ? '← ہوم پر واپس جائیں' : '← Back to Home'}
              </button>
            </div>
            {wishlistIds.length === 0 ? (
              <div className="bg-[#f6f9f6] rounded-2xl p-12 text-center border border-[#dce6de]">
                <p className="text-sm font-semibold text-[#505a52] mb-3">
                  {language === 'ur' ? 'آپ کی وِش لسٹ میں ابھی کوئی دوا شامل نہیں ہے۔' : 'Your wishlist is currently empty.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ type: 'home' })}
                  className="px-5 py-2.5 bg-[#054223] text-white rounded-lg text-xs font-bold hover:bg-[#032e18]"
                >
                  {language === 'ur' ? 'دوائیں تلاش کریں' : 'Explore Formulations'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {wishlistIds.map((id) => {
                  const product = catalogProducts.find((p) => p.id === id);
                  if (!product) return null;
                  return (
                    <div key={id} className="bg-white rounded-xl p-3 border border-[#dce6de] shadow-sm flex flex-col justify-between gap-3">
                      <div>
                        <button
                          type="button"
                          onClick={() => handleOpenProduct(product.id)}
                          className="w-full h-36 rounded-lg overflow-hidden bg-white border border-[#edf2ee] p-2 flex items-center justify-center mb-2"
                        >
                          <ResilientImage
                            src={product.image}
                            alt={product.imageAlt}
                            className="w-full h-full object-contain"
                            fallbackLabel={product.title}
                          />
                        </button>
                        <h3 className="text-xs font-bold text-[#101f16] line-clamp-2">
                          {product.title} {product.subtitle}
                        </h3>
                        <span className="text-xs font-extrabold text-[#054223] block mt-1">
                          Rs. {product.price.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            addToCart({
                              id: product.id,
                              title: `${product.title} ${product.subtitle}`,
                              price: product.price,
                              originalPrice: product.originalPrice,
                              image: product.image,
                              packSize: product.packSize,
                            })
                          }
                          className="flex-1 py-1.5 bg-[#054223] hover:bg-[#032e18] text-white text-[11px] font-bold rounded"
                        >
                          {language === 'ur' ? 'کارٹ میں ڈالیں' : 'Add to Cart'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(product.id)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded border border-red-200"
                          title="Remove from wishlist"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : route.type === 'home' ? (
          <>
            <HeroSection
              language={language}
              onShopDeals={() => {
                const el = document.getElementById('deals-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              onBookConsult={() => navigate({ type: 'consultation' })}
            />

            <CategoryStrip
              language={language}
              activeCategory="All"
              onSelectCategory={handleSelectCategory}
            />

            <DealsSection
              language={language}
              products={catalogProducts}
              onOpenProduct={handleOpenProduct}
            />

            <CustomBasketSection
              language={language}
              bundles={bundles}
              onCustomizeBasket={(basket: BasketPackage) =>
                navigate({ type: 'basket-builder', basketId: basket.id })
              }
            />

            <NaturalRemediesSection
              language={language}
              onOpenArticle={(articleId: string) =>
                navigate({ type: 'blog', articleId })
              }
              onOpenAllRemedies={() => navigate({ type: 'blog' })}
            />

            <TrustAndSaverSection
              language={language}
              products={catalogProducts}
              onOpenProduct={handleOpenProduct}
            />

            <ProductCatalogSection
              language={language}
              products={catalogProducts}
              wishlistIds={wishlistIds}
              onToggleWishlist={toggleWishlist}
              compareIds={compareIds}
              onToggleCompare={toggleCompare}
              onAddToCart={(prod) =>
                addToCart({
                  id: prod.id,
                  title: `${prod.title} ${prod.subtitle}`,
                  price: prod.price,
                  originalPrice: prod.originalPrice,
                  image: prod.image,
                  packSize: prod.packSize,
                })
              }
              onOpenProduct={handleOpenProduct}
              onBrowseAll={() => handleSelectCategory('All')}
            />

            <RecentlyViewedSection
              language={language}
              products={recentlyViewedIds
                .map((id) => catalogProducts.find((p) => p.id === id))
                .filter((p): p is Product => Boolean(p))}
              onOpenProduct={handleOpenProduct}
              onAddToCart={(prod) =>
                addToCart({
                  id: prod.id,
                  title: `${prod.title} ${prod.subtitle}`,
                  price: prod.price,
                  originalPrice: prod.originalPrice,
                  image: prod.image,
                  packSize: prod.packSize,
                })
              }
              onClear={() => setRecentlyViewedIds([])}
            />
          </>
        ) : route.type === 'product' && currentProduct ? (
          <ProductDetailPage
            product={currentProduct}
            allProducts={catalogProducts}
            language={language}
            isNotified={notifiedIds.includes(currentProduct.id)}
            isWishlisted={wishlistIds.includes(currentProduct.id)}
            onToggleWishlist={toggleWishlist}
            isCompared={compareIds.includes(currentProduct.id)}
            onToggleCompare={toggleCompare}
            onToggleNotify={handleToggleNotify}
            onBackHome={() => navigate({ type: 'home' })}
            onOpenCategory={handleSelectCategory}
            onOpenProduct={handleOpenProduct}
            onAddToCart={(prod, qty) =>
              addToCart(
                {
                  id: prod.id,
                  title: `${prod.title} ${prod.subtitle}`,
                  price: prod.price,
                  originalPrice: prod.originalPrice,
                  image: prod.image,
                  packSize: prod.packSize,
                },
                qty
              )
            }
            onBuyNow={(prod, qty) => {
              const expressItem: CartItem = {
                id: prod.id,
                title: `${prod.title} ${prod.subtitle}`,
                price: prod.price,
                originalPrice: prod.originalPrice,
                image: prod.image,
                packSize: prod.packSize,
                quantity: qty,
              };
              setExpressCheckoutItems([expressItem]);
            }}
            onOrderWhatsApp={() => navigate({ type: 'consultation' })}
          />
        ) : route.type === 'category' ? (
          <CategoryCollectionPage
            allProducts={catalogProducts}
            title={route.title}
            subtitle={route.subtitle}
            activeCategory={route.category}
            navId={route.navId}
            searchQuery={searchQuery}
            wishlistIds={wishlistIds}
            onToggleWishlist={toggleWishlist}
            onSelectCategory={handleSelectCategory}
            onBackHome={() => navigate({ type: 'home' })}
            onOpenProduct={handleOpenProduct}
            onAddToCart={(prod) =>
              addToCart({
                id: prod.id,
                title: `${prod.title} ${prod.subtitle}`,
                price: prod.price,
                originalPrice: prod.originalPrice,
                image: prod.image,
                packSize: prod.packSize,
              })
            }
          />
        ) : route.type === 'basket-builder' ? (
          <BasketBuilderPage
            initialBasketId={route.basketId}
            bundles={bundles}
            products={catalogProducts}
            onBackHome={() => navigate({ type: 'home' })}
            onAddBasketToCart={(title, price, itemsList, image) => {
              const basketItem: CartItem = {
                id: `basket-${title.toLowerCase().replace(/\s+/g, '-')}`,
                title,
                price,
                originalPrice: 5700,
                image,
                packSize: itemsList.join(' + '),
                quantity: 1,
              };
              addToCart(basketItem);
              setExpressCheckoutItems([basketItem]);
            }}
          />
        ) : route.type === 'blog' ? (
          <BlogPage
            products={catalogProducts}
            initialArticleId={route.articleId}
            onBackHome={() => navigate({ type: 'home' })}
            onOpenProduct={handleOpenProduct}
            onAddToCart={(prod) =>
              addToCart({
                id: prod.id,
                title: `${prod.title} ${prod.subtitle}`,
                price: prod.price,
                originalPrice: prod.originalPrice,
                image: prod.image,
                packSize: prod.packSize,
              })
            }
          />
        ) : route.type === 'consultation' ? (
          <ConsultationPage
            userId={authUserId}
            onBackHome={() => navigate({ type: 'home' })}
          />
        ) : route.type === 'checkout' ? (
          <CheckoutPage
            items={cart}
            catalogProducts={catalogProducts}
            isSignedIn={isAuthenticated}
            customerProfile={profile}
            defaultAddress={defaultAddress}
            savedAddresses={addresses}
            onUpdateQuantity={updateCartQuantity}
            onRemoveItem={removeCartItem}
            onClearCart={() => {
              setCart([]);
              setAbandonedCartSnapshot([]);
              try {
                localStorage.removeItem('karar_abandoned_cart_v1');
              } catch {}
              if (authUserId) {
                void markAbandonedCartRecoveredInSupabase(authUserId);
              }
            }}
            onOrderConfirmed={(receipt) => {
              const stampedReceipt: OrderReceipt = {
                ...receipt,
                customerEmail:
                  receipt.customerEmail?.trim().toLowerCase() ||
                  normalizedUserEmail ||
                  undefined,
                userId: receipt.userId || authUserId || undefined,
              };
              setOrders((prev) => {
                const updated = [stampedReceipt, ...prev];
                try {
                  localStorage.setItem(
                    STORAGE_KEYS.ORDERS,
                    JSON.stringify(updated)
                  );
                } catch {
                  // ignore
                }
                return updated;
              });
              showToast(
                `Order Confirmed #${stampedReceipt.orderId}`,
                'Saved to your Karar Matab account orders'
              );
              navigate({
                type: 'order-confirmation',
                orderId: stampedReceipt.orderId,
              });
            }}
            onGoToSignup={() => {
              setPendingCheckoutAfterAuth(true);
              navigate({ type: 'signup' });
            }}
            onGoToLogin={() => {
              setPendingCheckoutAfterAuth(true);
              navigate({ type: 'login' });
            }}
            onBackHome={() => navigate({ type: 'home' })}
          />
        ) : route.type === 'order-confirmation' ? (
          <OrderConfirmationPage
            order={confirmedOrder}
            onBackHome={() => navigate({ type: 'home' })}
            onOpenAccountOrders={() =>
              navigate({ type: 'account', tab: 'orders' })
            }
            onTrackOrder={(orderId) =>
              navigate({ type: 'track-order', orderId })
            }
            onGoToCheckout={() => navigate({ type: 'checkout' })}
          />
        ) : route.type === 'track-order' ? (
          <TrackOrderPage
            initialOrderId={route.orderId}
            orders={userOrders}
            currentUserEmail={normalizedUserEmail || undefined}
            currentUserId={authUserId}
            onBackHome={() => navigate({ type: 'home' })}
            onShopMore={() => navigate({ type: 'home' })}
          />
        ) : route.type === 'login' ? (
          <LoginPage
            pendingCheckout={pendingCheckoutAfterAuth}
            onBackHome={() => navigate({ type: 'home' })}
            onGoToSignup={() => navigate({ type: 'signup' })}
            onGoToAccount={() => navigate({ type: 'account', tab: 'profile' })}
            onGoToCheckout={() => {
              setPendingCheckoutAfterAuth(false);
              navigate({ type: 'checkout' });
            }}
            onAuthValidated={({ email, userId }) => {
              if (userId) setAuthUserId(userId);
              const isAdminEmail =
                email.trim().toLowerCase() === DEFAULT_ADMIN_EMAIL.toLowerCase();
              setProfile((prev) => ({
                ...prev,
                email,
                isSignedIn: true,
                role: isAdminEmail ? 'admin' : 'customer',
              }));
              showToast(
                'Signed In',
                pendingCheckoutAfterAuth
                  ? 'Returning to your Checkout...'
                  : `Welcome back, ${email}`
              );
            }}
          />
        ) : route.type === 'signup' ? (
          <SignupPage
            pendingCheckout={pendingCheckoutAfterAuth}
            onBackHome={() => navigate({ type: 'home' })}
            onGoToLogin={() => navigate({ type: 'login' })}
            onGoToPolicies={() => navigate({ type: 'info', topic: 'policies' })}
            onGoToAccount={() => navigate({ type: 'account', tab: 'profile' })}
            onGoToCheckout={() => {
              setPendingCheckoutAfterAuth(false);
              navigate({ type: 'checkout' });
            }}
            onSignupValidated={({
              fullName,
              email,
              phone,
              userId,
              hasSession,
            }) => {
              if (userId && hasSession) {
                setAuthUserId(userId);
              }
              setProfile((prev) => ({
                ...prev,
                fullName,
                email,
                phone,
                isSignedIn: hasSession,
              }));
              if (hasSession) {
                showToast(
                  'Account Created',
                  pendingCheckoutAfterAuth
                    ? 'Continuing to Checkout...'
                    : `Welcome, ${fullName}`
                );
                if (pendingCheckoutAfterAuth) {
                  setPendingCheckoutAfterAuth(false);
                  navigate({ type: 'checkout' });
                }
              } else {
                showToast(
                  'Verify Your Email',
                  `Confirmation link sent to ${email}`
                );
              }
            }}
          />
        ) : route.type === 'account' ? (
          <AccountPage
            initialTab={route.tab ?? 'dashboard'}
            profile={profile}
            addresses={addresses}
            orders={userOrders}
            allOrdersForAdmin={orders}
            products={catalogProducts}
            bundles={bundles}
            onUpdateProfile={async (next) => {
              setProfile(next);
              if (authUserId) {
                await saveCustomerProfileToSupabase(authUserId, next);
              }
              showToast('Profile Updated', 'Customer preferences saved');
            }}
            onAddAddress={handleAddAddress}
            onUpdateAddress={handleUpdateAddress}
            onDeleteAddress={handleDeleteAddress}
            onSetDefaultAddress={handleSetDefaultAddress}
            onSetDefaultBillingAddress={handleSetDefaultBillingAddress}
            onReorderItems={(items) => {
              items.forEach((it) =>
                addToCart(
                  {
                    id: it.id,
                    title: it.title,
                    price: it.price,
                    originalPrice: it.originalPrice,
                    image: it.image,
                    packSize: it.packSize,
                  },
                  it.quantity
                )
              );
              if (items.length > 0) {
                showToast(
                  'Added to Cart',
                  `${items.length} item(s) added at current live prices`
                );
                setIsMiniCartOpen(true);
              }
            }}
            onOpenOrderConfirmation={(orderId) =>
              navigate({ type: 'order-confirmation', orderId })
            }
            onTrackOrder={(orderId) =>
              navigate({ type: 'track-order', orderId })
            }
            onAdminClaimed={handleRefreshProfileRole}
            onSaveProductGallery={handleSaveProductGallery}
            onUpdateProduct={handleUpdateProduct}
            onAddNewProduct={handleAddNewProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateBundles={handleUpdateBundles}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onRefreshSale={handleRefreshSale}
            onOpenAdmin={() => navigate({ type: 'admin' })}
            recoveryMode={isPasswordRecovery}
            onRecoveryCompleted={() => setIsPasswordRecovery(false)}
            onSignOut={async () => {
              await signOutWithSupabase();
              try {
                localStorage.removeItem(STORAGE_KEYS.AUTH_UID);
                localStorage.removeItem('karar-matab-auth-session');
              } catch {
                // ignore
              }
              setAuthUserId(null);
              setProfile(DEFAULT_PROFILE);
              showToast('Signed Out', 'Session closed safely');
              navigate({ type: 'login' });
            }}
            onGoToLogin={() => navigate({ type: 'login' })}
            onBackHome={() => navigate({ type: 'home' })}
          />
        ) : route.type === 'admin' ? (
          <AdminProductGalleryManager
            profile={profile}
            products={catalogProducts}
            bundles={bundles}
            orders={orders}
            onGoToLogin={() => navigate({ type: 'login' })}
            onAdminClaimed={handleRefreshProfileRole}
            onSaveProductGallery={handleSaveProductGallery}
            onUpdateProduct={handleUpdateProduct}
            onAddNewProduct={handleAddNewProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateBundles={handleUpdateBundles}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onOrderTrackingUpdated={(orderId, patch) => {
              setOrders((prev) => {
                const updated = prev.map((o) =>
                  o.orderId === orderId
                    ? {
                        ...o,
                        status: patch.status,
                        trackingNumber:
                          patch.trackingNumber ?? o.trackingNumber,
                        courierName: patch.courierName ?? o.courierName,
                        estimatedDeliveryDate:
                          patch.estimatedDeliveryDate ??
                          o.estimatedDeliveryDate,
                      }
                    : o
                );
                try {
                  localStorage.setItem(
                    STORAGE_KEYS.ORDERS,
                    JSON.stringify(updated)
                  );
                } catch {
                  // ignore
                }
                return updated;
              });
            }}
            onMergeRemoteOrders={(remoteOrders) => {
              setOrders((prev) => {
                const map = new Map<string, OrderReceipt>();
                prev.forEach((o) => map.set(o.orderId, o));
                remoteOrders.forEach((o) => {
                  const existing = map.get(o.orderId);
                  map.set(
                    o.orderId,
                    existing
                      ? {
                          ...o,
                          customerEmail:
                            o.customerEmail || existing.customerEmail,
                          userId: o.userId || existing.userId,
                          items: o.items.length > 0 ? o.items : existing.items,
                        }
                      : o
                  );
                });
                const merged = Array.from(map.values());
                try {
                  localStorage.setItem(
                    STORAGE_KEYS.ORDERS,
                    JSON.stringify(merged)
                  );
                } catch {
                  // ignore
                }
                return merged;
              });
            }}
            onRefreshSale={handleRefreshSale}
            onBackToWebsite={() => navigate({ type: 'home' })}
          />
        ) : route.type === 'about' ? (
          <AboutPage
            onBackHome={() => navigate({ type: 'home' })}
            onOpenConsult={() => navigate({ type: 'consultation' })}
            onOpenContact={() => navigate({ type: 'contact' })}
          />
        ) : route.type === 'contact' ? (
          <ContactPage
            userId={authUserId}
            onBackHome={() => navigate({ type: 'home' })}
            onOpenConsult={() => navigate({ type: 'consultation' })}
          />
        ) : route.type === 'info' ? (
          <InfoPage
            topic={route.topic}
            onBackHome={() => navigate({ type: 'home' })}
            onOpenConsult={() => navigate({ type: 'consultation' })}
          />
        ) : null}

        {/* AI Recommendations Strip on home & product pages */}
        {route.type === 'home' || route.type === 'product' ? (
          <AIRecommendationsStrip
            sourceProduct={
              route.type === 'product'
                ? catalogProducts.find((p) => p.id === route.productId) ?? null
                : null
            }
            allProducts={catalogProducts}
            orders={userOrders}
            currency={selectedCurrency}
            rates={currencyRates}
            language={advLanguage}
            onOpenProduct={handleOpenProduct}
          />
        ) : null}

        {/* Advanced 2026 Quick Utility Bar (visible on storefront, hidden on admin) */}
        {route.type !== 'admin' ? (
          <div className="bg-[#f4faf6] border-t border-[#dcece3] py-2 px-4 sm:px-8">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsSmartSearchOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#cbe5d5] text-[#054223] font-bold hover:border-[#054223]"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Smart &amp; Voice Search</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsMembershipOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#cbe5d5] text-[#054223] font-bold hover:border-[#054223]"
                >
                  <Crown className="w-3.5 h-3.5 text-[#f6c431]" />
                  <span>Memberships &amp; Subscriptions</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsVendorPortalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#cbe5d5] text-[#054223] font-bold hover:border-[#054223]"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Sell on Marketplace</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedCurrency}
                  onChange={(e) => {
                    const next = e.target.value as SupportedCurrency;
                    setSelectedCurrency(next);
                    saveSelectedCurrency(next);
                  }}
                  aria-label="Select Currency"
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#cbe5d5] font-bold text-[#054223]"
                >
                  {(['PKR', 'USD', 'EUR', 'GBP', 'AED'] as SupportedCurrency[]).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <span className="inline-flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#054223]" />
                  <select
                    value={advLanguage}
                    onChange={(e) => {
                      const next = e.target.value as SupportedLanguage;
                      setAdvLanguage(next);
                      saveSelectedLanguage(next);
                    }}
                    aria-label="Select Language"
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#cbe5d5] font-bold text-[#054223]"
                  >
                    <option value="en">English (LTR)</option>
                    <option value="ur">اردو (RTL)</option>
                    <option value="ar">العربية (RTL)</option>
                  </select>
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </main>

      {route.type !== 'admin' ? (
        <Footer
          language={language}
          isSignedIn={isAuthenticated}
          onSelectNav={handleSelectNav}
          onSelectCategory={handleSelectCategory}
          onOpenInfoPage={(topic) => navigate({ type: 'info', topic })}
          onOpenAbout={() => navigate({ type: 'about' })}
          onOpenContact={() => navigate({ type: 'contact' })}
          onOpenTrackOrder={() => navigate({ type: 'track-order' })}
          onOpenConsult={() => navigate({ type: 'consultation' })}
          onOpenAccount={() => navigate({ type: 'account', tab: 'profile' })}
          onOpenLogin={() => navigate({ type: 'login' })}
          onOpenAdmin={() => navigate({ type: 'admin' })}
        />
      ) : null}

      {/* Express 3-Step Guest Checkout Modal */}
      <ExpressCheckoutModal
        isOpen={Boolean(expressCheckoutItems && expressCheckoutItems.length > 0)}
        items={expressCheckoutItems ?? []}
        isSignedIn={isAuthenticated}
        customerProfile={profile}
        defaultAddress={defaultAddress}
        onClose={() => setExpressCheckoutItems(null)}
        onBackToCart={() => {
          if (expressCheckoutItems && expressCheckoutItems.length > 0) {
            expressCheckoutItems.forEach((it) =>
              addToCart(
                {
                  id: it.id,
                  title: it.title,
                  price: it.price,
                  originalPrice: it.originalPrice,
                  image: it.image,
                  packSize: it.packSize,
                },
                it.quantity
              )
            );
          }
          setExpressCheckoutItems(null);
          navigate({ type: 'checkout' });
        }}
        onOrderConfirmed={(receipt) => {
          const stampedReceipt: OrderReceipt = {
            ...receipt,
            customerEmail:
              receipt.customerEmail?.trim().toLowerCase() ||
              normalizedUserEmail ||
              undefined,
            userId: receipt.userId || authUserId || undefined,
            trackingNumber:
              receipt.trackingNumber || generateTrackingNumber(receipt.orderId),
            status: receipt.status || 'Order Confirmed',
          };
          upsertShipmentForOrder(stampedReceipt);
          setOrders((prev) => {
            const updated = [stampedReceipt, ...prev];
            try {
              localStorage.setItem(
                STORAGE_KEYS.ORDERS,
                JSON.stringify(updated)
              );
            } catch {
              // ignore
            }
            return updated;
          });
          showToast(
            `Order #${stampedReceipt.orderId} placed successfully!`,
            `Tracking: ${stampedReceipt.trackingNumber}`
          );
        }}
        onTrackOrder={(orderId) => {
          const targetId = orderId || userOrders[0]?.orderId;
          setExpressCheckoutItems(null);
          navigate({ type: 'track-order', orderId: targetId });
        }}
      />

      {/* Mini Cart Slide-Over Drawer */}
      <MiniCartDrawer
        isOpen={isMiniCartOpen}
        language={language}
        items={cart}
        savedForLater={savedForLater}
        recentlyViewed={recentlyViewedIds
          .map((id) => catalogProducts.find((p) => p.id === id))
          .filter((p): p is Product => Boolean(p))}
        abandonedCount={abandonedCartSnapshot.reduce(
          (sum, it) => sum + it.quantity,
          0
        )}
        onClose={() => setIsMiniCartOpen(false)}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeCartItem}
        onSaveForLater={saveItemForLater}
        onMoveSavedToCart={moveSavedItemToCart}
        onRemoveSavedItem={removeSavedItem}
        onRestoreAbandoned={restoreAbandonedCart}
        onDismissAbandoned={dismissAbandonedCart}
        onOpenProduct={handleOpenProduct}
        onQuickAddProduct={(prod) =>
          addToCart({
            id: prod.id,
            title: `${prod.title} ${prod.subtitle}`,
            price: prod.price,
            originalPrice: prod.originalPrice,
            image: prod.image,
            packSize: prod.packSize,
          })
        }
        onProceedToCheckout={() => navigate({ type: 'checkout' })}
        onOpenWishlist={() => navigate({ type: 'wishlist' })}
      />

      {/* Compare Products Modal */}
      <CompareProductsModal
        isOpen={isCompareOpen}
        language={language}
        products={compareIds
          .map((id) => catalogProducts.find((p) => p.id === id))
          .filter((p): p is Product => Boolean(p))}
        onClose={() => setIsCompareOpen(false)}
        onRemoveProduct={(id) =>
          setCompareIds((prev) => prev.filter((itemId) => itemId !== id))
        }
        onClearAll={() => setCompareIds([])}
        onAddToCart={(prod) =>
          addToCart({
            id: prod.id,
            title: `${prod.title} ${prod.subtitle}`,
            price: prod.price,
            originalPrice: prod.originalPrice,
            image: prod.image,
            packSize: prod.packSize,
          })
        }
        onOpenProduct={handleOpenProduct}
      />


      {/* Floating Compare Bar */}
      {compareIds.length > 0 && route.type !== 'admin' ? (
        <div className="animate-km-fade fixed bottom-20 left-5 z-40 flex items-center gap-2 bg-[#054223] text-white px-3.5 py-2.5 rounded-full shadow-2xl border border-[#80bd93]/40">
          <ArrowLeftRight className="w-4 h-4 text-[#f6c431]" />
          <span className="text-xs font-extrabold">
            Compare ({compareIds.length}/4)
          </span>
          <button
            type="button"
            onClick={() => setIsCompareOpen(true)}
            className="px-3 py-1 rounded-full bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-[11px] font-extrabold transition-colors"
          >
            View
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            aria-label="Clear compare list"
            className="text-white/75 hover:text-white text-xs font-bold px-1"
          >
            ×
          </button>
        </div>
      ) : null}

      {/* Toast Notification with AJAX Mini Cart shortcut */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-5 right-5 z-50 transition-all duration-300 flex items-center gap-2.5 bg-[#054223] text-white px-4 py-3 rounded-xl shadow-2xl border border-[#80bd93]/30 ${
          toast.visible
            ? 'translate-y-0 opacity-100'
            : 'translate-y-16 opacity-0 pointer-events-none'
        }`}
      >
        <CheckCircle2 className="w-5 h-5 text-[#f6c431] shrink-0" />
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-bold truncate">{toast.title}</p>
          <p className="text-[11px] text-[#d6ebd9] truncate">{toast.subtitle}</p>
        </div>
        {toast.title.toLowerCase().includes('added to basket') ? (
          <button
            type="button"
            onClick={() => setIsMiniCartOpen(true)}
            className="ml-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-[11px] font-extrabold shrink-0"
          >
            <ShoppingBag className="w-3 h-3" />
            <span>Cart</span>
          </button>
        ) : null}
      </div>
      {/* Advanced 2026 Floating Widgets & Modals */}
      {route.type !== 'admin' ? (
        <>
          <FloatingAiAssistant
            products={catalogProducts}
            orders={userOrders}
            currency={selectedCurrency}
            rates={currencyRates}
            language={advLanguage}
            onOpenProduct={handleOpenProduct}
          />
          <FloatingLiveChat
            customerName={profile.fullName}
            customerEmail={profile.email}
            language={advLanguage}
          />
          <SmartVoiceSearchModal
            open={isSmartSearchOpen}
            onClose={() => setIsSmartSearchOpen(false)}
            products={catalogProducts}
            currency={selectedCurrency}
            rates={currencyRates}
            language={advLanguage}
            onOpenProduct={handleOpenProduct}
          />
          <MembershipSubscriptionsModal
            open={isMembershipOpen}
            onClose={() => setIsMembershipOpen(false)}
            customerEmail={profile.email}
            currency={selectedCurrency}
            rates={currencyRates}
          />
          <VendorPortalModal
            open={isVendorPortalOpen}
            onClose={() => setIsVendorPortalOpen(false)}
            defaultEmail={profile.email}
            defaultName={profile.fullName}
          />
        </>
      ) : null}
      </div>
    </MotionConfig>
  );
}
