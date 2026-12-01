import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AdminProductGalleryManager } from './components/AdminProductGalleryManager';
import { CategoryStrip } from './components/CategoryStrip';
import { CustomBasketSection } from './components/CustomBasketSection';
import { DealsSection } from './components/DealsSection';
import { ExpressCheckoutModal } from './components/ExpressCheckoutModal';
import { FlashSaleBanner } from './components/FlashSaleBanner';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PageBanner } from './components/PageBanner';
import { ProductCatalogSection } from './components/ProductCatalogSection';
import { TrustAndSaverSection } from './components/TrustAndSaverSection';
import { UpcomingSection } from './components/UpcomingSection';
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
  addAddressToSupabase,
  deleteAddressFromSupabase,
  deleteProductFromSupabase,
  fetchCustomerAccountData,
  fetchProductGalleriesFromSupabase,
  saveCustomerProfileToSupabase,
  saveProductToSupabase,
  setDefaultAddressInSupabase,
  signOutWithSupabase,
  updateOrderStatusInSupabase,
} from './services/api';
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
  if (segment === 'info' && param) {
    if (param === 'about') return { type: 'about' };
    if (param === 'contact') return { type: 'contact' };
    return { type: 'info', topic: param as InfoTopic };
  }
  return { type: 'home' };
}

export default function App() {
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

  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] =
    useState(false);

  const isAuthenticated = Boolean(profile.isSignedIn && authUserId);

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
        setOrders((prev) => {
          const map = new Map<string, OrderReceipt>();
          prev.forEach((o) => map.set(o.orderId, o));
          data.orders.forEach((o) => map.set(o.orderId, o));
          return Array.from(map.values());
        });
      }
    };

    void getSupabaseClient().then((client) => {
      if (!client || !active) return;

      void client.auth.getSession().then(({ data }) => {
        if (!active) return;
        const user = data.session?.user;
        if (user) {
          setAuthUserId(user.id);
          void hydrateUserData(user.id, user.email ?? undefined);
        } else {
          setAuthUserId(null);
          setProfile((prev) =>
            prev.isSignedIn ? { ...prev, isSignedIn: false } : prev
          );
        }
      });

      const { data: listener } = client.auth.onAuthStateChange(
        (_event, session) => {
          if (!active) return;
          const user = session?.user;
          if (user) {
            setAuthUserId(user.id);
            void hydrateUserData(user.id, user.email ?? undefined);
          } else {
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

  const confirmedOrder =
    route.type === 'order-confirmation'
      ? (route.orderId
          ? orders.find((o) => o.orderId === route.orderId) ?? orders[0] ?? null
          : orders[0] ?? null)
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
      prev.map((a) => ({ ...a, isDefault: a.id === id }))
    );
    showToast('Default Address Updated', 'Ready for faster checkout');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101f16]">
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
          onOpenCartPage={() => navigate({ type: 'checkout' })}
          onOpenConsultPage={() => navigate({ type: 'consultation' })}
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

      <main className="w-full flex-1 flex flex-col">
        {route.type === 'home' ? (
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

            <FlashSaleBanner
              language={language}
              onGrabDeals={() => {
                const el = document.getElementById('deals-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            <DealsSection
              language={language}
              products={catalogProducts}
              onOpenProduct={handleOpenProduct}
            />

            <CustomBasketSection
              onCustomizeBasket={(basket: BasketPackage) =>
                navigate({ type: 'basket-builder', basketId: basket.id })
              }
            />

            <TrustAndSaverSection
              products={catalogProducts}
              onOpenProduct={handleOpenProduct}
            />

            <ProductCatalogSection
              products={catalogProducts}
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

            <UpcomingSection
              products={catalogProducts}
              notifiedIds={notifiedIds}
              onOpenProduct={handleOpenProduct}
            />
          </>
        ) : route.type === 'product' && currentProduct ? (
          <ProductDetailPage
            product={currentProduct}
            allProducts={catalogProducts}
            isNotified={notifiedIds.includes(currentProduct.id)}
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
            isSignedIn={isAuthenticated}
            customerProfile={profile}
            defaultAddress={defaultAddress}
            onUpdateQuantity={updateCartQuantity}
            onRemoveItem={removeCartItem}
            onClearCart={() => setCart([])}
            onOrderConfirmed={(receipt) => {
              setOrders((prev) => {
                const updated = [receipt, ...prev];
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
                `Order Confirmed #${receipt.orderId}`,
                'Saved to your Karar Matab account orders'
              );
              navigate({ type: 'order-confirmation', orderId: receipt.orderId });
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
            orders={orders}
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
              setProfile((prev) => ({
                ...prev,
                email,
                isSignedIn: true,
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
            initialTab={route.tab ?? 'profile'}
            profile={profile}
            addresses={addresses}
            orders={orders}
            products={catalogProducts}
            onUpdateProfile={async (next) => {
              setProfile(next);
              if (authUserId) {
                await saveCustomerProfileToSupabase(authUserId, next);
              }
              showToast('Profile Updated', 'Customer preferences saved');
            }}
            onAddAddress={handleAddAddress}
            onDeleteAddress={handleDeleteAddress}
            onSetDefaultAddress={handleSetDefaultAddress}
            onOpenOrderConfirmation={(orderId) =>
              navigate({ type: 'order-confirmation', orderId })
            }
            onAdminClaimed={handleRefreshProfileRole}
            onSaveProductGallery={handleSaveProductGallery}
            onUpdateProduct={handleUpdateProduct}
            onAddNewProduct={handleAddNewProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onRefreshSale={handleRefreshSale}
            onOpenAdmin={() => navigate({ type: 'admin' })}
            onSignOut={async () => {
              await signOutWithSupabase();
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
            orders={orders}
            onGoToLogin={() => navigate({ type: 'login' })}
            onAdminClaimed={handleRefreshProfileRole}
            onSaveProductGallery={handleSaveProductGallery}
            onUpdateProduct={handleUpdateProduct}
            onAddNewProduct={handleAddNewProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrderStatus={handleUpdateOrderStatus}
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
      </main>

      {route.type !== 'admin' ? (
        <Footer
          onSelectNav={handleSelectNav}
          onSelectCategory={handleSelectCategory}
          onOpenInfoPage={(topic) => navigate({ type: 'info', topic })}
          onOpenAbout={() => navigate({ type: 'about' })}
          onOpenContact={() => navigate({ type: 'contact' })}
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
          setOrders((prev) => {
            const updated = [receipt, ...prev];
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
            `Order #${receipt.orderId} placed successfully!`,
            'Confirmation saved · Dispatch queued'
          );
        }}
        onTrackOrder={(orderId) => {
          const targetId = orderId || orders[0]?.orderId;
          setExpressCheckoutItems(null);
          navigate({ type: 'track-order', orderId: targetId });
        }}
      />

      {/* Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-5 right-5 z-50 transition-all duration-300 flex items-center gap-2.5 bg-[#0b4a26] text-white px-4 py-3 rounded-xl shadow-2xl border border-[#80bd93]/30 ${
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
      </div>
    </div>
  );
}
