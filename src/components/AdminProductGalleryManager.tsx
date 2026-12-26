import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  Boxes,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Gift,
  ImagePlus,
  Layers,
  LayoutDashboard,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MapPin,
  Minus,
  Moon,
  Package,
  Percent,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  TrendingUp,
  Truck,
  Upload,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { HEALTH_CATEGORIES, resolveProductGallery } from '../data/catalog';
import { computeLowStockAlerts } from '../services/adminAnalytics';
import {
  loadAdminDarkMode,
  loadAdminSettings,
  loadManagedCustomers,
  loadStockThresholds,
  saveAdminDarkMode,
  saveStockThreshold,
} from '../services/adminDashboardService';
import { loadReturnRequests } from '../services/accountService';
import {
  ConsultationBookingRecord,
  DEFAULT_ADMIN_EMAIL,
  DEFAULT_ADMIN_PASSWORD,
  deleteProductFromSupabase,
  deleteProductImageFromStorage,
  fetchAllOrdersForAdminFromSupabase,
  fetchConsultationsForAdmin,
  fetchContactInquiriesForAdmin,
  fetchSubscribersFromSupabase,
  isSafeImageUrl,
  saveProductGalleryToSupabase,
  saveProductToSupabase,
  uploadProductImageToStorage,
} from '../services/api';
import {
  loadBundles,
  loadCoupons,
  saveBundles,
  saveCoupons,
} from '../services/storeExtras';
import {
  AdminManagedCustomer,
  AdminSectionId,
  AdminSettings,
  BasketPackage,
  CategoryFilter,
  ContactInquiryPayload,
  CouponCode,
  CustomerProfile,
  OrderReceipt,
  Product,
  ProductImageRecord,
} from '../types';
import { AdminCustomersEnhanced } from './AdminCustomersEnhanced';
import { AdminInventoryAlertsPanel } from './AdminInventoryAlertsPanel';
import { AdminOverviewPanel } from './AdminOverviewPanel';
import {
  AdminProductAdvancedFields,
  ProductAdvancedValues,
} from './AdminProductAdvancedFields';
import { AdminReportsPanel } from './AdminReportsPanel';
import { AdminReturnsManager } from './AdminReturnsManager';
import { AdminAdvanced2026Hub } from './AdminAdvanced2026Hub';
import { AdminSettingsPanel } from './AdminSettingsPanel';
import { AdminShippingManager } from './AdminShippingManager';
import { ResilientImage } from './ResilientImage';

interface AdminProductGalleryManagerProps {
  profile: CustomerProfile;
  products: Product[];
  bundles?: BasketPackage[];
  orders?: OrderReceipt[];
  onGoToLogin: () => void;
  onAdminClaimed: () => Promise<void> | void;
  onSaveProductGallery: (
    productId: string,
    images: ProductImageRecord[]
  ) => void;
  onUpdateProduct?: (product: Product) => void;
  onAddNewProduct?: (product: Product) => void;
  onDeleteProduct?: (productId: string) => void;
  onUpdateBundles?: (bundles: BasketPackage[]) => void;
  onUpdateOrderStatus?: (orderId: string, status: OrderReceipt['status']) => void;
  onOrderTrackingUpdated?: (
    orderId: string,
    patch: {
      status: string;
      trackingNumber?: string;
      courierName?: string;
      estimatedDeliveryDate?: string;
    }
  ) => void;
  onMergeRemoteOrders?: (remoteOrders: OrderReceipt[]) => void;
  onRefreshSale?: () => Promise<void> | void;
  onBackToWebsite?: () => void;
}

const DEFAULT_ADMIN_KEY = DEFAULT_ADMIN_PASSWORD;
const ADMIN_STORAGE_KEY = 'karar_admin_secret_key';

export const AdminProductGalleryManager: React.FC<
  AdminProductGalleryManagerProps
> = ({
  profile,
  products,
  bundles: externalBundles,
  orders = [],
  onSaveProductGallery,
  onUpdateProduct,
  onAddNewProduct,
  onDeleteProduct,
  onUpdateBundles,
  onUpdateOrderStatus,
  onOrderTrackingUpdated,
  onMergeRemoteOrders,
  onRefreshSale,
  onBackToWebsite,
}) => {
  // Authentication & Security (Password is hidden and never printed in UI)
  const [adminEmailInput, setAdminEmailInput] = useState<string>(() => {
    try {
      return localStorage.getItem('karar_admin_remember_email') || '';
    } catch {
      return '';
    }
  });
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return localStorage.getItem('karar_admin_remember_me') === 'true';
    } catch {
      return false;
    }
  });
  const [forgotPwdHint, setForgotPwdHint] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [adminPasswordError, setAdminPasswordError] = useState<string | null>(null);

  // Clear any legacy auto-unlock tokens so Admin ALWAYS asks for password on entry
  useEffect(() => {
    try {
      sessionStorage.removeItem('karar_admin_authed_v3');
      localStorage.removeItem('karar_admin_authed_remember');
    } catch {
      // ignore
    }
  }, []);

  // Active Admin Section
  const [activeSection, setActiveSection] = useState<AdminSectionId>('overview');
  const [adminDarkMode, setAdminDarkMode] = useState<boolean>(() => loadAdminDarkMode());
  const [adminSettings, setAdminSettings] = useState<AdminSettings>(() => loadAdminSettings());
  const [stockThresholds, setStockThresholds] = useState<Record<string, number>>(() =>
    loadStockThresholds()
  );
  const [managedCustomers, setManagedCustomers] = useState<AdminManagedCustomer[]>(() =>
    loadManagedCustomers()
  );
  const returnRequests = useMemo(() => loadReturnRequests(), [activeSection, orders.length]);
  const lowStockAlertsCount = useMemo(
    () =>
      computeLowStockAlerts(
        products,
        stockThresholds,
        adminSettings.defaultLowStockThreshold
      ).length,
    [products, stockThresholds, adminSettings.defaultLowStockThreshold]
  );
  const handleToggleDarkMode = () => {
    setAdminDarkMode((prev) => {
      const next = !prev;
      saveAdminDarkMode(next);
      return next;
    });
  };
  const handleSaveProductThreshold = (productId: string, threshold: number) => {
    const next = saveStockThreshold(productId, threshold);
    setStockThresholds(next);
  };
  const actorEmail = profile.email || DEFAULT_ADMIN_EMAIL;

  // Bundles & Coupons Management State
  const [managedBundles, setManagedBundles] = useState<BasketPackage[]>(
    () => externalBundles ?? loadBundles()
  );
  useEffect(() => {
    if (externalBundles) setManagedBundles(externalBundles);
  }, [externalBundles]);

  const [newBundleTitle, setNewBundleTitle] = useState('');
  const [newBundleCategory, setNewBundleCategory] = useState<CategoryFilter>('All');
  const [newBundlePrice, setNewBundlePrice] = useState('2990');
  const [newBundleOrigPrice, setNewBundleOrigPrice] = useState('3750');
  const [newBundleBadge, setNewBundleBadge] = useState('BUNDLE DEAL');
  const [newBundleItems, setNewBundleItems] = useState('');
  const [newBundleDesc, setNewBundleDesc] = useState('');

  const [coupons, setCoupons] = useState<CouponCode[]>(() => loadCoupons());
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'flat'>('percent');
  const [newCouponValue, setNewCouponValue] = useState('15');
  const [newCouponMinOrder, setNewCouponMinOrder] = useState('1000');
  const [newCouponDesc, setNewCouponDesc] = useState('');

  // Mobile menu toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sale Refresh & Orders/Customers/Categories state
  const [isRefreshingSale, setIsRefreshingSale] = useState(false);
  const [isSyncingOrders, setIsSyncingOrders] = useState(false);
  const [orderSearchTerm, setOrderSearchTerm] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [categorySearchTerm, setCategorySearchTerm] = useState('');
  const [subscribers, setSubscribers] = useState<string[]>([]);
  const [consultations, setConsultations] = useState<
    ConsultationBookingRecord[]
  >([]);
  const [inquiries, setInquiries] = useState<ContactInquiryPayload[]>([]);
  const [customCategoryMeta, setCustomCategoryMeta] = useState<
    Record<string, { title: string; subtitle: string }>
  >(() => {
    try {
      const raw = localStorage.getItem('karar_admin_categories_meta_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [editingCategoryKey, setEditingCategoryKey] = useState<string | null>(
    null
  );
  const [editingCatTitle, setEditingCatTitle] = useState('');
  const [editingCatSubtitle, setEditingCatSubtitle] = useState('');

  // Products & Gallery Management State
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter | 'All'>('All');
  const [onlySaleFilter, setOnlySaleFilter] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    products[0]?.id ?? ''
  );
  const [draftImages, setDraftImages] = useState<ProductImageRecord[]>([]);
  const [previewIdx, setPreviewIdx] = useState(0);

  // Product Full Edit Modal
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showAddProductModal, setShowAddProductModal] = useState(false);

  // Image Zoom Modal
  const [zoomImageSrc, setZoomImageSrc] = useState<string | null>(null);

  // Delete Product Confirmation Modal
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // New Product Form State
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryFilter>('Digestion');
  const [newCategoryLabel, setNewCategoryLabel] = useState('Digestive & Gut Health');
  const [newPrice, setNewPrice] = useState('1450');
  const [newOrigPrice, setNewOrigPrice] = useState('1850');
  const [newDiscount, setNewDiscount] = useState('20');
  const [newPackSize, setNewPackSize] = useState('250g Jar');
  const [newMizaj, setNewMizaj] = useState('Cool & Moist (Moatadil)');
  const [newDosage, setNewDosage] = useState('5g with lukewarm water before bedtime');
  const [newIngredients, setNewIngredients] = useState('Ajwain, Saunf, Gond Kateera, Badiyan');
  const [newDescription, setNewDescription] = useState(
    'Classical Tibb-e-Unani formulation prepared with hand-graded botanical herbs to restore natural digestive balance.'
  );
  const [newImageUrl, setNewImageUrl] = useState('/assets/aistudio/image_660cf042.png');
  const [newStockStatus, setNewStockStatus] = useState<
    'in-stock' | 'low-stock' | 'upcoming'
  >('in-stock');
  const [newStockCount, setNewStockCount] = useState('25');
  const [newAdvanced, setNewAdvanced] = useState<ProductAdvancedValues>({
    productType: 'simple',
    subcategory: '',
    sku: '',
    barcode: '',
    tags: [],
    relatedProductIds: [],
    galleryUrls: [],
    videoUrls: [],
    variations: [],
    isFeatured: false,
    isDigital: false,
    digitalFileName: '',
    digitalDownloadUrl: '',
  });

  // Loading & Feedback
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [savingGallery, setSavingGallery] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const fileInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const multiFileInputRef = useRef<HTMLInputElement | null>(null);

  // Get Expected Password
  const getExpectedAdminPassword = (): string => {
    try {
      const custom = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (custom && custom.trim().length >= 4) {
        return custom.trim();
      }
    } catch {
      // fallback
    }
    return DEFAULT_ADMIN_KEY;
  };

  // Password Verification Submit
  const handleVerifyPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminPasswordError(null);
    setForgotPwdHint(false);

    const trimmedEmail = adminEmailInput.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setAdminPasswordError('Please enter a valid admin email address.');
      return;
    }

    const expected = getExpectedAdminPassword();
    const isEmailValid = trimmedEmail === DEFAULT_ADMIN_EMAIL.toLowerCase();
    const isPasswordValid = adminPasswordInput.trim() === expected;

    if (isEmailValid && isPasswordValid) {
      try {
        if (rememberMe) {
          localStorage.setItem('karar_admin_remember_me', 'true');
          localStorage.setItem('karar_admin_remember_email', adminEmailInput.trim());
        } else {
          localStorage.removeItem('karar_admin_remember_me');
          localStorage.removeItem('karar_admin_remember_email');
        }
      } catch {
        // ignore
      }
      setIsAdminAuthenticated(true);
      setAdminPasswordInput('');
    } else {
      setAdminPasswordError('Incorrect admin email or password. Please try again.');
    }
  };

  const handleSignOutAdmin = () => {
    setIsAdminAuthenticated(false);
    setAdminPasswordInput('');
  };

  // Active Selected Product
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0],
    [products, selectedProductId]
  );

  // Synchronize Draft Images when Selected Product Changes
  useEffect(() => {
    if (!selectedProduct) return;
    const existing = resolveProductGallery(selectedProduct);
    setDraftImages(existing.slice(0, 4));
    setPreviewIdx(0);
  }, [selectedProduct]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        categoryFilter === 'All' ? true : p.category === categoryFilter;
      const matchQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.subtitle && p.subtitle.toLowerCase().includes(q)) ||
        p.category.toLowerCase().includes(q) ||
        p.price.toString().includes(q);
      const matchSale = !onlySaleFilter || Boolean(p.discountPercent && p.discountPercent > 0) || Boolean(p.originalPrice && p.originalPrice > p.price);
      return matchCat && matchQuery && matchSale;
    });
  }, [products, categoryFilter, searchTerm, onlySaleFilter]);

  // Sale Stats
  const saleProductsCount = useMemo(
    () => products.filter((p) => (p.discountPercent && p.discountPercent > 0) || (p.originalPrice && p.originalPrice > p.price)).length,
    [products]
  );

  const inStockCount = useMemo(
    () => products.filter((p) => p.stockStatus !== 'upcoming').length,
    [products]
  );

  // Orders Stats & Filtered List
  const pendingOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          !o.status ||
          o.status === 'Awaiting Confirmation' ||
          o.status === 'pending'
      ).length,
    [orders]
  );

  const deliveredOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'delivered').length,
    [orders]
  );

  const totalOrdersRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus =
        orderStatusFilter === 'All' ||
        (o.status ?? 'Awaiting Confirmation') === orderStatusFilter;
      const matchQuery =
        !q ||
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.address.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [orders, orderSearchTerm, orderStatusFilter]);

  const handleSyncOrdersFromSupabase = async (silent = false) => {
    setIsSyncingOrders(true);
    try {
      const [res, subsRes, consultList, inquiryList] = await Promise.all([
        fetchAllOrdersForAdminFromSupabase(),
        fetchSubscribersFromSupabase(),
        fetchConsultationsForAdmin(),
        fetchContactInquiriesForAdmin(),
      ]);
      if (res.data.length > 0 && onMergeRemoteOrders) {
        onMergeRemoteOrders(res.data);
      }
      if (subsRes.data.length > 0) setSubscribers(subsRes.data);
      setConsultations(consultList);
      setInquiries(inquiryList);
      if (!silent) {
        setStatusMessage({
          type: 'success',
          text:
            res.data.length > 0
              ? `Synced ${res.data.length} orders, ${consultList.length} consultations & ${inquiryList.length} messages.`
              : `Refreshed (${orders.length} orders, ${consultList.length} consultations, ${inquiryList.length} messages).`,
        });
      }
    } catch {
      if (!silent) {
        setStatusMessage({
          type: 'error',
          text: 'Could not reach remote orders. Showing locally saved records.',
        });
      }
    } finally {
      setIsSyncingOrders(false);
    }
  };

  useEffect(() => {
    if (isAdminAuthenticated) {
      void handleSyncOrdersFromSupabase(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminAuthenticated]);

  // Derived Customers Directory (aggregated from saved Orders + active signed-in profile)
  const customerDirectory = useMemo(() => {
    interface AdminCustomerSummary {
      key: string;
      name: string;
      phone: string;
      city: string;
      address: string;
      email?: string;
      ordersCount: number;
      totalSpent: number;
      lastOrderId?: string;
      lastOrderDate?: string;
    }

    const map = new Map<string, AdminCustomerSummary>();

    orders.forEach((order) => {
      const normalizedPhone = order.phone.replace(/\D/g, '');
      const key =
        normalizedPhone || order.customerName.trim().toLowerCase() || order.orderId;
      const existing = map.get(key);
      if (existing) {
        existing.ordersCount += 1;
        existing.totalSpent += Number(order.total) || 0;
        if (!existing.city && order.city) existing.city = order.city;
        if (!existing.address && order.address) existing.address = order.address;
      } else {
        map.set(key, {
          key,
          name: order.customerName || 'Guest Customer',
          phone: order.phone || 'N/A',
          city: order.city || 'Pakistan',
          address: order.address || '',
          ordersCount: 1,
          totalSpent: Number(order.total) || 0,
          lastOrderId: order.orderId,
          lastOrderDate: order.createdAt || '',
        });
      }
    });

    if (profile.isSignedIn && (profile.fullName || profile.email)) {
      const normalizedPhone = profile.phone.replace(/\D/g, '');
      const key = normalizedPhone || profile.email.toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, {
          key,
          name: profile.fullName || 'Registered Customer',
          phone: profile.phone || 'Not provided',
          city: profile.city || 'Lahore',
          address: 'Registered Customer Account',
          email: profile.email,
          ordersCount: 0,
          totalSpent: 0,
        });
      } else if (key && map.has(key) && profile.email) {
        const entry = map.get(key)!;
        if (!entry.email) entry.email = profile.email;
      }
    }

    return Array.from(map.values());
  }, [orders, profile]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearchTerm.trim().toLowerCase();
    if (!q) return customerDirectory;
    return customerDirectory.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        c.address.toLowerCase().includes(q)
    );
  }, [customerDirectory, customerSearchTerm]);

  // Derived Categories Overview
  const categorySummaries = useMemo(() => {
    const allCategoryKeys: CategoryFilter[] = [
      'Digestion',
      'Joint Care',
      'Vitality',
      'Immunity',
      'Raw Herbs',
      'Herbal Oils',
      'Cooling',
      'Dental',
    ];

    const list = allCategoryKeys.map((catKey) => {
      const preset = HEALTH_CATEGORIES.find((h) => h.filterCategory === catKey);
      const override = customCategoryMeta[catKey];
      const catProducts = products.filter((p) => p.category === catKey);
      const inStock = catProducts.filter((p) => p.stockStatus !== 'upcoming').length;
      const onSale = catProducts.filter(
        (p) =>
          (p.discountPercent && p.discountPercent > 0) ||
          (p.originalPrice && p.originalPrice > p.price)
      ).length;
      const prices = catProducts.map((p) => p.price);
      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
      const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

      return {
        key: catKey,
        title: override?.title || preset?.title || catKey,
        subtitle:
          override?.subtitle ||
          preset?.subtitle ||
          `Classical Unani remedies for ${catKey}`,
        productCount: catProducts.length,
        inStockCount: inStock,
        onSaleCount: onSale,
        minPrice,
        maxPrice,
        sampleImage: catProducts[0]?.image || '/assets/aistudio/image_660cf042.png',
      };
    });

    const q = categorySearchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.key.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q)
    );
  }, [products, customCategoryMeta, categorySearchTerm]);

  const handleSaveCategoryMeta = (catKey: string) => {
    if (!editingCatTitle.trim()) return;
    const next = {
      ...customCategoryMeta,
      [catKey]: {
        title: editingCatTitle.trim(),
        subtitle: editingCatSubtitle.trim(),
      },
    };
    setCustomCategoryMeta(next);
    try {
      localStorage.setItem(
        'karar_admin_categories_meta_v1',
        JSON.stringify(next)
      );
    } catch {
      // ignore
    }
    setEditingCategoryKey(null);
    setStatusMessage({
      type: 'success',
      text: `Updated category "${editingCatTitle.trim()}" details.`,
    });
  };

  // Trigger Sale Refresh
  const handleTriggerSaleRefresh = async () => {
    setIsRefreshingSale(true);
    setStatusMessage(null);
    try {
      if (onRefreshSale) {
        await onRefreshSale();
      }
      setStatusMessage({
        type: 'success',
        text: 'Sale Refreshed! All store discount rates, promotional prices, and active deals have been re-synchronized.',
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Failed to refresh sale. Please try again.',
      });
    } finally {
      setIsRefreshingSale(false);
    }
  };

  // Gallery Slot Operations
  const handleSlotUrlChange = (idx: number, url: string) => {
    setDraftImages((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, imageUrl: url } : item))
    );
  };

  const handleSlotAltChange = (idx: number, alt: string) => {
    setDraftImages((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, altText: alt } : item))
    );
  };

  const handleSetMainSlot = (idx: number) => {
    setDraftImages((prev) =>
      prev.map((item, i) => ({ ...item, isMain: i === idx }))
    );
    setPreviewIdx(idx);
    setStatusMessage({
      type: 'success',
      text: `Set Slot #${idx + 1} as the primary cover photo for ${selectedProduct?.title}.`,
    });
  };

  const handleDeleteSlot = async (idx: number) => {
    const target = draftImages[idx];
    if (target?.storagePath) {
      await deleteProductImageFromStorage(target.storagePath);
    }
    setDraftImages((prev) => {
      const updated = prev.filter((_, i) => i !== idx);
      if (updated.length > 0 && !updated.some((item) => item.isMain)) {
        updated[0] = { ...updated[0], isMain: true };
      }
      return updated;
    });
    setPreviewIdx(0);
    setStatusMessage({
      type: 'success',
      text: `Removed Slot #${idx + 1}. Remember to click "Save Gallery" to publish.`,
    });
  };

  const handleUploadMultiFiles = async (files: FileList | null) => {
    if (!files || !selectedProduct) return;
    const availableSlots = 4 - draftImages.length;
    if (availableSlots <= 0) {
      setStatusMessage({
        type: 'error',
        text: 'Maximum 4 images allowed per product gallery.',
      });
      return;
    }

    const filesToUpload = Array.from(files).slice(0, availableSlots);
    setUploadingSlot(draftImages.length);
    setStatusMessage(null);

    try {
      const uploadedRecords: ProductImageRecord[] = [];
      for (let i = 0; i < filesToUpload.length; i++) {
        const file = filesToUpload[i];
        const res = await uploadProductImageToStorage(selectedProduct.id, file);
        if (res.error || !res.publicUrl) {
          setStatusMessage({
            type: 'error',
            text: res.error ?? `Failed to upload ${file.name}.`,
          });
          return;
        }
        uploadedRecords.push({
          imageUrl: res.publicUrl,
          storagePath: res.storagePath,
          altText: `${selectedProduct.title} View ${draftImages.length + i + 1}`,
          isMain: draftImages.length === 0 && i === 0,
          sortOrder: draftImages.length + i,
        });
      }

      setDraftImages((prev) => [...prev, ...uploadedRecords].slice(0, 4));
      setStatusMessage({
        type: 'success',
        text: `Uploaded ${uploadedRecords.length} photo(s) to Supabase Storage.`,
      });
    } finally {
      setUploadingSlot(null);
      if (multiFileInputRef.current) {
        multiFileInputRef.current.value = '';
      }
    }
  };

  const handleReplaceSlotFile = async (slotIdx: number, file: File | null) => {
    if (!file || !selectedProduct) return;
    setUploadingSlot(slotIdx);
    setStatusMessage(null);
    try {
      const prevPath = draftImages[slotIdx]?.storagePath;
      const res = await uploadProductImageToStorage(selectedProduct.id, file);
      if (res.error || !res.publicUrl) {
        setStatusMessage({
          type: 'error',
          text: res.error ?? 'Upload failed.',
        });
        return;
      }

      if (prevPath) {
        await deleteProductImageFromStorage(prevPath);
      }

      setDraftImages((prev) =>
        prev.map((item, idx) =>
          idx === slotIdx
            ? {
                ...item,
                imageUrl: res.publicUrl!,
                storagePath: res.storagePath,
              }
            : item
        )
      );
      setPreviewIdx(slotIdx);
      setStatusMessage({
        type: 'success',
        text: `Replaced Slot #${slotIdx + 1}. Click "Save Gallery" to publish.`,
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleAddEmptyUrlSlot = () => {
    if (!selectedProduct || draftImages.length >= 4) return;
    setDraftImages((prev) => [
      ...prev,
      {
        imageUrl: '',
        storagePath: null,
        altText: `${selectedProduct.title} View ${prev.length + 1}`,
        isMain: prev.length === 0,
        sortOrder: prev.length,
      },
    ]);
  };

  // Save Gallery
  const handleSaveGalleryChanges = async () => {
    if (!selectedProduct) return;
    const valid = draftImages.filter((img) => img.imageUrl.trim().length > 0);
    if (valid.length === 0) {
      setStatusMessage({
        type: 'error',
        text: 'Add at least one valid image URL or uploaded photo.',
      });
      return;
    }

    const normalized = valid.slice(0, 4).map((img, idx) => ({
      ...img,
      imageUrl: img.imageUrl.trim(),
      altText: img.altText.trim() || `${selectedProduct.title} Angle ${idx + 1}`,
      sortOrder: idx,
    }));
    if (!normalized.some((i) => i.isMain)) {
      normalized[0].isMain = true;
    }

    setSavingGallery(true);
    setStatusMessage(null);

    try {
      const supabaseRes = await saveProductGalleryToSupabase(
        selectedProduct.id,
        normalized
      );
      if (supabaseRes.error) {
        setStatusMessage({
          type: 'error',
          text: supabaseRes.error,
        });
      }

      onSaveProductGallery(selectedProduct.id, normalized);

      const mainImg = normalized.find((i) => i.isMain) ?? normalized[0];
      const updatedProd: Product = {
        ...selectedProduct,
        image: mainImg.imageUrl,
        imageAlt: mainImg.altText,
        gallery: normalized.map((img) => img.imageUrl),
        galleryImages: normalized,
      };

      onUpdateProduct?.(updatedProd);
      void saveProductToSupabase(updatedProd);

      setStatusMessage({
        type: 'success',
        text: `Saved ${normalized.length} gallery images for "${selectedProduct.title}" to website & Supabase.`,
      });
    } finally {
      setSavingGallery(false);
    }
  };

  // Quick Product Editor Submit
  const handleSaveProductDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    onUpdateProduct?.(editingProduct);
    await saveProductToSupabase(editingProduct);

    setStatusMessage({
      type: 'success',
      text: `Successfully updated "${editingProduct.title}". Changes are live on website.`,
    });
    setEditingProduct(null);
  };

  // Create New Product Submit
  const handleCreateNewProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setStatusMessage({ type: 'error', text: 'Product title is required.' });
      return;
    }

    const slugId = `karar-${newTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

    const priceNum = Math.max(1, parseInt(newPrice, 10) || 1200);
    const origPriceNum = newOrigPrice ? parseInt(newOrigPrice, 10) : undefined;
    const discountNum = newDiscount ? parseInt(newDiscount, 10) : undefined;

    const primaryImg = newImageUrl.trim() || '/assets/aistudio/image_660cf042.png';
    const combinedGallery = Array.from(
      new Set([primaryImg, ...newAdvanced.galleryUrls].filter(Boolean))
    );
    const totalStock =
      newAdvanced.productType === 'variable' && newAdvanced.variations.length > 0
        ? newAdvanced.variations.reduce((sum, v) => sum + (v.stockCount || 0), 0)
        : Math.max(0, parseInt(newStockCount, 10) || 0);

    const newProd: Product = {
      id: slugId,
      title: newTitle.trim(),
      subtitle: newSubtitle.trim(),
      productType: newAdvanced.productType,
      category: newCategory,
      categoryLabel: newCategoryLabel,
      subcategory: newAdvanced.subcategory.trim() || undefined,
      price: priceNum,
      originalPrice: origPriceNum,
      discountPercent: discountNum,
      rating: 5.0,
      reviewsCount: 1,
      image: primaryImg,
      imageAlt: `${newTitle} Pure Unani Formulation`,
      gallery: combinedGallery,
      videoUrls: newAdvanced.videoUrls,
      variations: newAdvanced.variations,
      sku: newAdvanced.sku.trim() || undefined,
      barcode: newAdvanced.barcode.trim() || undefined,
      tags: newAdvanced.tags,
      relatedProductIds: newAdvanced.relatedProductIds,
      isFeatured: newAdvanced.isFeatured,
      isDigital: newAdvanced.isDigital || newAdvanced.productType === 'digital',
      digitalFileName: newAdvanced.digitalFileName.trim() || undefined,
      digitalDownloadUrl: newAdvanced.digitalDownloadUrl.trim() || undefined,
      packSize: newPackSize.trim() || '250g Jar',
      mizaj: newMizaj.trim() || 'Balanced (Motadil)',
      dosage: newDosage.trim(),
      ingredients: newIngredients
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description: newDescription.trim(),
      stockStatus: newStockStatus,
      stockCount: totalStock,
    };

    onAddNewProduct?.(newProd);
    await saveProductToSupabase(newProd);

    setShowAddProductModal(false);
    setSelectedProductId(newProd.id);
    setStatusMessage({
      type: 'success',
      text: `Created new formulation "${newProd.title}" and saved to live storefront!`,
    });

    // Reset Form
    setNewTitle('');
    setNewSubtitle('');
    setNewStockStatus('in-stock');
    setNewStockCount('25');
    setNewAdvanced({
      productType: 'simple',
      subcategory: '',
      sku: '',
      barcode: '',
      tags: [],
      relatedProductIds: [],
      galleryUrls: [],
      videoUrls: [],
      variations: [],
      isFeatured: false,
      isDigital: false,
      digitalFileName: '',
      digitalDownloadUrl: '',
    });
  };

  // Delete Product Handler
  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    const targetId = productToDelete.id;
    const targetTitle = productToDelete.title;
    setIsDeleting(true);
    setStatusMessage(null);
    try {
      onDeleteProduct?.(targetId);
      await deleteProductFromSupabase(targetId);

      if (selectedProductId === targetId) {
        const remaining = products.filter((p) => p.id !== targetId);
        if (remaining.length > 0) {
          setSelectedProductId(remaining[0].id);
        }
      }

      if (editingProduct?.id === targetId) {
        setEditingProduct(null);
      }

      setStatusMessage({
        type: 'success',
        text: `"${targetTitle}" has been removed from your store catalog.`,
      });
      setProductToDelete(null);
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Failed to remove product. Please try again.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // =========================================================================
  // PASSWORD GATE: Full-Screen Split Portal matching image_831d113f.png
  // (Admin password remains completely hidden and never exposed in UI)
  // =========================================================================
  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-screen w-full flex flex-col bg-[#fbf9f0] relative overflow-x-hidden">
        {/* Main Split-Screen Container */}
        <div className="flex-1 flex flex-col lg:flex-row relative">
          {/* LEFT PANEL: Deep Forest Green with Curved Golden Edge & Herbal Background */}
          <div className="relative w-full lg:w-[54%] bg-[#054223] text-white flex flex-col justify-between px-6 sm:px-12 lg:px-16 py-10 sm:py-12 overflow-hidden">
            {/* Subtle Bottom Botanical Mortar Photo Overlay */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] opacity-28 mix-blend-luminosity bg-cover bg-bottom"
              style={{
                backgroundImage:
                  "url('/src/assets/images/botanical_herbs_mortar_1796038070356.jpg')",
                maskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.85) 55%, rgba(0,0,0,1) 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.85) 55%, rgba(0,0,0,1) 100%)',
              }}
            />

            {/* Top-left subtle botanical leaf silhouette */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 -left-6 w-44 h-44 text-[#0d562d] opacity-60"
              viewBox="0 0 120 120"
              fill="currentColor"
            >
              <path d="M12 10 C42 18, 66 44, 68 78 C40 72, 18 46, 12 10 Z" />
              <path d="M62 2 C84 18, 96 42, 86 68 C68 54, 58 28, 62 2 Z" />
            </svg>

            {/* Curved Right Golden Edge Divider (Desktop) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 100 1000"
              preserveAspectRatio="none"
              className="hidden lg:block pointer-events-none absolute top-0 right-0 h-full w-16 z-20"
            >
              <path
                d="M72,0 C110,250 18,520 55,1000 L100,1000 L100,0 Z"
                fill="#fbf9f0"
              />
              <path
                d="M72,0 C110,250 18,520 55,1000"
                fill="none"
                stroke="#cfa43b"
                strokeWidth="5"
              />
            </svg>

            {/* Left Content */}
            <div className="relative z-10 flex flex-col gap-6 max-w-lg my-auto py-4">
              {/* Top Brand Lockup */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#054223]/90 border border-[#cfa43b]/40 p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                  <ResilientImage
                    src="/assets/aistudio/image_660cf042.png"
                    alt="Karar Matab Crest"
                    className="w-full h-full object-contain"
                    fallbackLabel="KM"
                  />
                </div>
                <div className="h-10 w-[1px] bg-[#cfa43b]/55" />
                <div>
                  <div className="font-display-serif text-2xl sm:text-[28px] font-bold tracking-tight leading-none">
                    <span className="text-white">Karar </span>
                    <span className="text-[#e3b548]">Matab</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="h-[1px] w-4 bg-[#cfa43b]/70" />
                    <span className="font-display-serif italic text-[11px] text-[#e5d29c] tracking-wide">
                      Pure Unani Herbal Care
                    </span>
                    <span className="h-[1px] w-4 bg-[#cfa43b]/70" />
                  </div>
                </div>
              </div>

              {/* ADMIN PORTAL Badge */}
              <div>
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#cfa43b]/60 bg-[#054223]/60 text-[#f3dca0] text-[10px] font-extrabold tracking-widest uppercase">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#e3b548]" />
                  <span>ADMIN PORTAL</span>
                </span>
              </div>

              {/* Hero Heading & Subtitle */}
              <div className="flex flex-col gap-3">
                <h1 className="font-display-serif text-3xl sm:text-5xl font-bold leading-[1.12] tracking-tight text-white">
                  Welcome to Your
                  <br />
                  <span className="text-[#e3b548]">Admin</span>{' '}
                  <span>Dashboard</span>
                </h1>
                <p className="text-sm text-[#c7dcd0] leading-relaxed max-w-md">
                  Manage products, orders, customers and store operations.
                </p>
              </div>

              {/* 4 Feature List Rows */}
              <div className="flex flex-col divide-y divide-white/15 border-t border-b border-white/15 max-w-md mt-2">
                {[
                  {
                    icon: <Package className="w-4 h-4 text-[#e3b548]" />,
                    label: 'Products & Inventory',
                  },
                  {
                    icon: <ShoppingCart className="w-4 h-4 text-[#e3b548]" />,
                    label: 'Orders & Customers',
                  },
                  {
                    icon: <TrendingUp className="w-4 h-4 text-[#e3b548]" />,
                    label: 'Reports & Analytics',
                  },
                  {
                    icon: <Settings className="w-4 h-4 text-[#e3b548]" />,
                    label: 'Store Settings',
                  },
                ].map((feat) => (
                  <div
                    key={feat.label}
                    className="flex items-center gap-3.5 py-3.5"
                  >
                    <div className="w-8 h-8 rounded-full border border-[#cfa43b]/60 bg-[#054223]/80 flex items-center justify-center shrink-0">
                      {feat.icon}
                    </div>
                    <span className="text-sm font-semibold text-white/95">
                      {feat.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Warm Cream Background + Centered Login Card */}
          <div className="relative flex-1 bg-[#fbf9f0] flex items-center justify-center px-5 py-10 sm:p-10 lg:p-14 overflow-hidden">
            {/* Subtle Botanical Leaves in Top-Right and Bottom-Right Corners */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 -right-4 w-32 h-32 text-[#4c9a4d] opacity-75"
              viewBox="0 0 100 100"
              fill="currentColor"
            >
              <path d="M90 10 C60 15, 45 38, 52 62 C72 56, 88 36, 90 10 Z" />
              <path d="M62 2 C45 12, 34 28, 38 44 C52 40, 62 24, 62 2 Z" />
            </svg>
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 -right-3 w-36 h-36 text-[#69ad56] opacity-70"
              viewBox="0 0 100 100"
              fill="currentColor"
            >
              <path d="M88 92 C60 86, 46 62, 54 38 C74 44, 88 66, 88 92 Z" />
              <path d="M52 98 C34 86, 26 68, 34 50 C48 56, 56 76, 52 98 Z" />
            </svg>

            {/* Elevated Login Card */}
            <div className="relative z-10 w-full max-w-[430px] bg-white rounded-3xl border border-[#ece6d3] shadow-[0_20px_50px_rgba(7,60,31,0.08)] p-7 sm:p-9 flex flex-col gap-5">
              {/* Top Crest & Brand */}
              <div className="flex flex-col items-center text-center">
                <div className="flex items-center justify-center gap-3 w-48">
                  <span className="h-[1px] flex-1 bg-[#cfa43b]/70" />
                  <div className="w-10 h-10 flex items-center justify-center">
                    <ResilientImage
                      src="/assets/aistudio/image_660cf042.png"
                      alt="Karar Matab Logo"
                      className="w-9 h-9 object-contain"
                      fallbackLabel="KM"
                    />
                  </div>
                  <span className="h-[1px] flex-1 bg-[#cfa43b]/70" />
                </div>

                <span className="font-display-serif text-2xl font-extrabold text-[#054223] tracking-tight mt-1">
                  Karar Matab
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="h-[1px] w-5 bg-[#cfa43b]/60" />
                  <span className="font-display-serif italic text-[11px] text-[#446653]">
                    Pure Unani Herbal Care
                  </span>
                  <span className="h-[1px] w-5 bg-[#cfa43b]/60" />
                </div>

                <h2 className="font-display-serif text-2xl font-extrabold text-[#101f16] mt-4">
                  Admin Login
                </h2>
                <p className="text-xs text-[#647067] mt-0.5">
                  Sign in to manage your store
                </p>
              </div>

              {/* Activation / Verification Info Banner */}
              <div className="rounded-xl bg-[#eaf6ef] border border-[#cbe5d5] px-4 py-2.5 text-center text-[11px] font-medium text-[#1b5e36] leading-snug">
                First-run activation: Sign in with your admin email &amp; password to unlock access.
              </div>

              {/* Error Alert */}
              {adminPasswordError ? (
                <div
                  role="alert"
                  className="rounded-xl bg-[#fff2f2] border border-[#f5c2c2] px-4 py-2.5 text-xs font-bold text-[#ba1a1a] flex items-center justify-center gap-2 text-center"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{adminPasswordError}</span>
                </div>
              ) : null}

              {/* Forgot Password Polite Hint (never leaks password) */}
              {forgotPwdHint ? (
                <div className="rounded-xl bg-[#fef9e7] border border-[#e6cf8b] px-4 py-2.5 text-[11px] font-semibold text-[#6e4f00] text-center">
                  Please contact the Karar Matab store owner or site administrator to reset your admin credentials.
                </div>
              ) : null}

              {/* Form */}
              <form onSubmit={handleVerifyPassword} className="flex flex-col gap-3.5">
                {/* Email Input with Addon Icon */}
                <div className="flex items-stretch rounded-xl border border-[#d5ddd7] bg-white overflow-hidden focus-within:border-[#054223] focus-within:ring-2 focus-within:ring-[#054223]/15 transition-all">
                  <div className="w-11 bg-[#f8faf8] border-r border-[#e4eae5] flex items-center justify-center text-[#4b5b52] shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="admin-email-field"
                    type="email"
                    required
                    autoFocus={!adminEmailInput}
                    value={adminEmailInput}
                    onChange={(e) => {
                      setAdminEmailInput(e.target.value);
                      if (adminPasswordError) setAdminPasswordError(null);
                    }}
                    placeholder="Email Address"
                    aria-label="Admin Email Address"
                    className="w-full px-3.5 py-2.5 text-sm text-[#101f16] placeholder:text-[#7c8880] focus:outline-none bg-transparent"
                  />
                </div>

                {/* Password Input with Lock Icon & Eye Toggle */}
                <div className="flex items-stretch rounded-xl border border-[#d5ddd7] bg-white overflow-hidden focus-within:border-[#054223] focus-within:ring-2 focus-within:ring-[#054223]/15 transition-all relative">
                  <div className="w-11 bg-[#f8faf8] border-r border-[#e4eae5] flex items-center justify-center text-[#4b5b52] shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="admin-password-field"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoFocus={Boolean(adminEmailInput)}
                    value={adminPasswordInput}
                    onChange={(e) => {
                      setAdminPasswordInput(e.target.value);
                      if (adminPasswordError) setAdminPasswordError(null);
                    }}
                    placeholder="Password"
                    aria-label="Admin Password"
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm text-[#101f16] placeholder:text-[#7c8880] focus:outline-none bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="px-3 flex items-center justify-center text-[#707971] hover:text-[#054223]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#404942] select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-[#cbd5ce] text-[#054223] focus:ring-[#054223]"
                    />
                    <span className="font-medium">Remember Me</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setForgotPwdHint((prev) => !prev)}
                    className="font-bold text-[#054223] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Sign In CTA Button */}
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-1"
                >
                  <LogIn className="w-4 h-4 text-[#f6c431]" />
                  <span>Sign In</span>
                </button>
              </form>

              {/* Divider + Back to Website */}
              <div className="flex flex-col items-center gap-3 pt-1">
                <div className="flex items-center gap-3 w-full text-[11px] text-[#8c968f]">
                  <span className="h-[1px] flex-1 bg-[#e5ece7]" />
                  <span>or</span>
                  <span className="h-[1px] flex-1 bg-[#e5ece7]" />
                </div>

                {onBackToWebsite ? (
                  <button
                    type="button"
                    onClick={onBackToWebsite}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#054223] hover:text-[#032e18] hover:underline transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Website</span>
                  </button>
                ) : null}

                {/* Trust Badge */}
                <div className="flex items-center gap-2 pt-2 border-t border-[#f1efe6] w-full justify-center">
                  <ShieldCheck className="w-5 h-5 text-[#149e49] shrink-0" />
                  <div className="text-left leading-tight">
                    <span className="text-[11px] font-bold text-[#054223] block">
                      Secure Admin Access
                    </span>
                    <span className="text-[10px] text-[#707971] block">
                      Your data is safe with us
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Strip */}
        <footer className="w-full bg-[#054223] border-t border-[#cfa43b]/35 py-3 px-6 flex items-center justify-center gap-4 text-[11px] text-[#e5d29c] shrink-0">
          <span className="hidden sm:block h-[1px] flex-1 max-w-xs bg-[#cfa43b]/40" />
          <span className="font-medium tracking-wide">
            &copy; {new Date().getFullYear()} Karar Matab. All rights reserved.
          </span>
          <span className="hidden sm:block h-[1px] flex-1 max-w-xs bg-[#cfa43b]/40" />
        </footer>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED ADMIN DASHBOARD: FOCUSED EXCLUSIVELY ON PRODUCTS ("sirf product rakho")
  // =========================================================================
  const activePreview = draftImages[previewIdx] ?? draftImages[0];

  return (
    <div
      className={`w-full min-h-screen p-2 sm:p-4 lg:p-6 flex flex-col items-center justify-center transition-colors ${
        adminDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#e8f6f0] text-[#101f16]'
      }`}
    >
      <div
        className={`w-full max-w-[1440px] rounded-3xl shadow-xl border overflow-hidden flex flex-col lg:flex-row min-h-[820px] ${
          adminDarkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-[#d6ebd9]/80'
        }`}
      >
        {/* ===================================================================
            SIDEBAR (Enterprise 13-Section Navigation + Bundles/Coupons)
            =================================================================== */}
        <aside
          className={`w-full lg:w-64 border-r p-4 flex flex-col justify-between shrink-0 ${
            adminDarkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-[#e8f2ec]'
          }`}
        >
          <div className="flex flex-col gap-6">
            {/* Brand Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#e3f4ec] flex items-center justify-center p-1.5 shrink-0 border border-[#b2e2cd]">
                  <ResilientImage
                    src="/assets/aistudio/image_660cf042.png"
                    alt="Karar Matab Logo"
                    className="w-full h-full object-contain"
                    fallbackLabel="KM"
                  />
                </div>
                <div className="leading-tight">
                  <h1 className="font-extrabold text-base text-[#101f16] tracking-tight">
                    Karar Matab
                  </h1>
                  <span className="text-[11px] font-semibold text-[#054223]">
                    Admin Portal
                  </span>
                </div>
              </div>

              {/* Mobile Menu Toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                className="lg:hidden p-2 rounded-lg text-[#054223] hover:bg-[#f1faf5]"
                aria-label="Toggle admin navigation"
              >
                <Boxes className="w-5 h-5" />
              </button>
            </div>

            {/* Sidebar Navigation: Products, Orders, Refresh Sale, Exit Admin */}
            <nav
              aria-label="Admin Navigation"
              className={`flex flex-col gap-2 ${
                mobileMenuOpen ? 'flex' : 'hidden lg:flex'
              }`}
            >
              {/* Enterprise Admin Sidebar (All 13 Sections + Bundles & Coupons) */}
              {(
                [
                  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard, badge: null },
                  { id: 'analytics', label: 'Analytics', icon: BarChart3, badge: null },
                  { id: 'orders', label: 'Orders', icon: ShoppingCart, badge: String(orders.length) },
                  { id: 'products', label: 'Products', icon: Package, badge: String(products.length) },
                  { id: 'categories', label: 'Categories', icon: Layers, badge: '8' },
                  { id: 'customers', label: 'Customers', icon: Users, badge: String(Math.max(customerDirectory.length, managedCustomers.length)) },
                  { id: 'inventory', label: 'Inventory', icon: Boxes, badge: null },
                  {
                    id: 'low-stock',
                    label: 'Low Stock Alerts',
                    icon: AlertTriangle,
                    badge: lowStockAlertsCount > 0 ? String(lowStockAlertsCount) : '0',
                    alert: lowStockAlertsCount > 0,
                  },
                  { id: 'reports', label: 'Revenue Reports', icon: FileSpreadsheet, badge: null },
                  { id: 'best-sellers', label: 'Best-Selling Products', icon: Award, badge: null },
                  { id: 'returns', label: 'Refund Management', icon: RotateCcw, badge: 'RMA' },
                  { id: 'shipping', label: 'Shipping Management', icon: Truck, badge: null },
                  { id: 'bundles', label: 'Bundles', icon: Gift, badge: String(managedBundles.length) },
                  { id: 'coupons', label: 'Coupons', icon: Tag, badge: String(coupons.filter((c) => c.active).length) },
                  { id: 'advanced-2026', label: 'Advanced Features', icon: Sparkles, badge: '14' },
                  { id: 'settings', label: 'Settings', icon: Settings, badge: null },
                ] as Array<{
                  id: AdminSectionId;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                  badge: string | null;
                  alert?: boolean;
                }>
              ).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      active
                        ? 'bg-[#054223] text-white shadow-xs'
                        : adminDarkMode
                        ? 'text-slate-200 hover:bg-slate-800'
                        : 'text-[#101f16] hover:bg-[#eaf5ee]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active
                            ? 'text-[#f6c431]'
                            : item.alert
                            ? 'text-amber-500'
                            : adminDarkMode
                            ? 'text-emerald-400'
                            : 'text-[#054223]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge !== null ? (
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                          active
                            ? 'bg-[#f6c431] text-[#101f16]'
                            : item.alert
                            ? 'bg-rose-500 text-white'
                            : adminDarkMode
                            ? 'bg-slate-800 text-slate-300'
                            : 'bg-[#e3f4ec] text-[#054223]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              {/* Quick Action: Refresh Sale & Catalog */}
              <button
                type="button"
                onClick={handleTriggerSaleRefresh}
                disabled={isRefreshingSale}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all text-[#054223] bg-[#f0faf4] hover:bg-[#e0f5ea] border border-[#cbe8dc] disabled:opacity-60"
              >
                <div className="flex items-center gap-2.5">
                  <RefreshCw
                    className={`w-4 h-4 text-[#054223] ${
                      isRefreshingSale ? 'animate-spin' : ''
                    }`}
                  />
                  <span>Refresh Sale</span>
                </div>
                <span className="text-[10px] font-bold text-[#446653]">
                  Sync
                </span>
              </button>

              {/* 6. Exit Admin / Go to Storefront */}
              {onBackToWebsite ? (
                <button
                  type="button"
                  onClick={onBackToWebsite}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all text-[#054223] bg-[#f0faf4] hover:bg-[#dff5e8] border border-[#b2e2cd]"
                >
                  <div className="flex items-center gap-2.5">
                    <ArrowLeft className="w-4 h-4 text-[#054223]" />
                    <span>Exit Admin</span>
                  </div>
                  <span className="text-[10px] font-bold text-[#446653]">
                    Store &rarr;
                  </span>
                </button>
              ) : null}

              {/* Quick Summary Pill inside Sidebar */}
              <div className="p-3.5 rounded-2xl bg-[#f8faf8] border border-[#e5ede7] flex flex-col gap-1.5 mt-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#707971]">
                  Store Overview
                </span>
                <div className="flex items-center justify-between text-xs text-[#404942]">
                  <span>Saved Orders:</span>
                  <span className="font-extrabold text-[#054223] tabular-nums">
                    {orders.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#404942]">
                  <span>Customers:</span>
                  <span className="font-extrabold text-[#054223] tabular-nums">
                    {customerDirectory.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#404942]">
                  <span>On Sale / Deals:</span>
                  <span className="font-extrabold text-[#054223] tabular-nums">
                    {saleProductsCount}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#404942]">
                  <span>Active In Stock:</span>
                  <span className="font-extrabold text-[#149e49] tabular-nums">
                    {inStockCount}
                  </span>
                </div>
              </div>
            </nav>
          </div>

          {/* Sidebar Footer Controls */}
          <div className="pt-6 border-t border-[#edf5f0] flex flex-col gap-2 mt-4">
            {onBackToWebsite ? (
              <button
                type="button"
                onClick={onBackToWebsite}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#054223] bg-[#eef8f3] hover:bg-[#d8f2e3] transition-colors border border-[#bce4cc]"
              >
                <div className="flex items-center gap-2">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Exit Admin to Website</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleSignOutAdmin}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#8a3333] hover:bg-[#fff2f2] transition-colors text-left"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Admin Dashboard</span>
            </button>
          </div>
        </aside>

        {/* ===================================================================
            MAIN CANVAS: PRODUCTS MANAGEMENT & 4-PHOTO GALLERY STUDIO
            =================================================================== */}
        <main
          className={`flex-1 flex flex-col min-w-0 ${
            adminDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#fcfdfd] text-[#101f16]'
          }`}
        >
          {/* Top Bar with Search, Low-Stock Bell, Dark Mode & Action Controls */}
          <div
            className={`min-h-[68px] py-2.5 px-5 sm:px-7 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
              adminDarkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-[#edf4f0]'
            }`}
          >
            <div className="flex items-center gap-3">
              <h2 className="text-lg sm:text-xl font-extrabold">
                {activeSection === 'overview'
                  ? 'Dashboard Overview'
                  : activeSection === 'analytics'
                  ? 'Sales & Growth Analytics'
                  : activeSection === 'inventory'
                  ? 'Inventory Management'
                  : activeSection === 'low-stock'
                  ? 'Low Stock Alerts'
                  : activeSection === 'reports'
                  ? 'Revenue Reports'
                  : activeSection === 'best-sellers'
                  ? 'Best-Selling Products'
                  : activeSection === 'settings'
                  ? 'Settings & Audit Logs'
                  : activeSection === 'orders'
                  ? 'Customer Orders'
                  : activeSection === 'shipping'
                  ? 'Shipping & Delivery Management'
                  : activeSection === 'returns'
                  ? 'Refund Management'
                  : activeSection === 'bundles'
                  ? 'Bundle Deals Management'
                  : activeSection === 'coupons'
                  ? 'Coupons & Promo Codes'
                  : activeSection === 'customers'
                  ? 'Customer Management'
                  : activeSection === 'categories'
                  ? 'Health Categories'
                  : 'Product & Stock Management'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('low-stock')}
                className={`relative p-2 rounded-xl border transition-colors ${
                  adminDarkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                    : 'bg-[#f4faf6] border-[#d6ebd9] text-[#054223] hover:bg-[#e3f4ec]'
                }`}
                title="Low Stock Notifications"
              >
                <Bell className="w-4 h-4" />
                {lowStockAlertsCount > 0 ? (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-extrabold tabular-nums">
                    {lowStockAlertsCount}
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                onClick={handleToggleDarkMode}
                className={`p-2 rounded-xl border transition-colors ${
                  adminDarkMode
                    ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                    : 'bg-[#f4faf6] border-[#d6ebd9] text-[#054223] hover:bg-[#e3f4ec]'
                }`}
                title={adminDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {adminDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Search input in top bar */}
              <div className="relative hidden md:block">
                <Search className="w-4 h-4 text-[#707971] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={
                    activeSection === 'orders'
                      ? orderSearchTerm
                      : activeSection === 'customers'
                      ? customerSearchTerm
                      : activeSection === 'categories'
                      ? categorySearchTerm
                      : searchTerm
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (activeSection === 'orders') setOrderSearchTerm(val);
                    else if (activeSection === 'customers')
                      setCustomerSearchTerm(val);
                    else if (activeSection === 'categories')
                      setCategorySearchTerm(val);
                    else setSearchTerm(val);
                  }}
                  placeholder={
                    activeSection === 'orders'
                      ? 'Search order ID, name, phone...'
                      : activeSection === 'customers'
                      ? 'Search customer name, phone, city...'
                      : activeSection === 'categories'
                      ? 'Search categories...'
                      : 'Search products, prices...'
                  }
                  className="pl-9 pr-3 py-1.5 rounded-full bg-[#f4faf6] border border-[#d6ebd9] text-xs text-[#101f16] focus:outline-none focus:border-[#054223] w-56"
                />
              </div>

              {activeSection === 'orders' ? (
                <button
                  type="button"
                  onClick={() => handleSyncOrdersFromSupabase(false)}
                  disabled={isSyncingOrders}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f6c431] hover:bg-[#e0b024] text-[#101f16] text-xs font-extrabold shadow-xs transition-colors disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#101f16] ${
                      isSyncingOrders ? 'animate-spin' : ''
                    }`}
                  />
                  <span>
                    {isSyncingOrders ? 'Syncing...' : 'Refresh Orders'}
                  </span>
                </button>
              ) : activeSection === 'customers' ? (
                <button
                  type="button"
                  onClick={() => handleSyncOrdersFromSupabase(false)}
                  disabled={isSyncingOrders}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f6c431] hover:bg-[#e0b024] text-[#101f16] text-xs font-extrabold shadow-xs transition-colors disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#101f16] ${
                      isSyncingOrders ? 'animate-spin' : ''
                    }`}
                  />
                  <span>Sync Customers</span>
                </button>
              ) : (
                <>
                  {/* Refresh Sale Button */}
                  <button
                    type="button"
                    onClick={handleTriggerSaleRefresh}
                    disabled={isRefreshingSale}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f6c431] hover:bg-[#e0b024] text-[#101f16] text-xs font-extrabold shadow-xs transition-colors disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#101f16] ${
                        isRefreshingSale ? 'animate-spin' : ''
                      }`}
                    />
                    <span>
                      {isRefreshingSale ? 'Refreshing...' : 'Refresh Sale'}
                    </span>
                  </button>

                  {/* Add Formulation Button */}
                  <button
                    type="button"
                    onClick={() => setShowAddProductModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold shadow-xs transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#f6c431]" />
                    <span>Add Product</span>
                  </button>
                </>
              )}

              {/* Exit Admin Button */}
              {onBackToWebsite ? (
                <button
                  type="button"
                  onClick={onBackToWebsite}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f0faf4] hover:bg-[#dcf4e6] text-[#054223] border border-[#a2deb8] text-xs font-bold transition-all shadow-xs"
                  title="Exit admin and return to website"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#054223]" />
                  <span>Exit Admin</span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Status Alert Notification */}
          {statusMessage ? (
            <div className="px-5 sm:px-8 pt-4">
              <div
                role="status"
                className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center justify-between border ${
                  statusMessage.type === 'error'
                    ? 'bg-[#fff2f2] border-[#f5c2c2] text-[#ba1a1a]'
                    : 'bg-[#f0faf4] border-[#a0dec0] text-[#054223]'
                }`}
              >
                <div className="flex items-center gap-2">
                  {statusMessage.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#149e49]" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusMessage(null)}
                  className="p-1 opacity-60 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : null}

          {activeSection === 'overview' || activeSection === 'analytics' ? (
            <AdminOverviewPanel
              mode={activeSection}
              orders={orders}
              products={products}
              returnRequests={returnRequests}
              managedCustomers={managedCustomers}
              thresholdOverrides={stockThresholds}
              defaultLowStockThreshold={adminSettings.defaultLowStockThreshold}
              darkMode={adminDarkMode}
              onNavigateSection={setActiveSection}
            />
          ) : activeSection === 'reports' || activeSection === 'best-sellers' ? (
            <AdminReportsPanel
              mode={activeSection}
              orders={orders}
              products={products}
              returnRequests={returnRequests}
              darkMode={adminDarkMode}
              actorEmail={actorEmail}
            />
          ) : activeSection === 'inventory' || activeSection === 'low-stock' ? (
            <AdminInventoryAlertsPanel
              mode={activeSection}
              products={products}
              thresholdOverrides={stockThresholds}
              defaultLowStockThreshold={adminSettings.defaultLowStockThreshold}
              darkMode={adminDarkMode}
              actorEmail={actorEmail}
              onSaveThreshold={handleSaveProductThreshold}
              onUpdateProduct={onUpdateProduct}
            />
          ) : activeSection === 'advanced-2026' ? (
            <AdminAdvanced2026Hub
              products={products}
              darkMode={adminDarkMode}
              actorEmail={actorEmail}
            />
          ) : activeSection === 'settings' ? (
            <AdminSettingsPanel
              settings={adminSettings}
              onSettingsSaved={setAdminSettings}
              darkMode={adminDarkMode}
              onToggleDarkMode={handleToggleDarkMode}
              actorEmail={actorEmail}
            />
          ) : activeSection === 'bundles' ? (
            /* =================================================================
               BUNDLE DEALS MANAGEMENT SECTION
               ================================================================= */
            <div className="p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
              <div className="rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-4">
                <h3 className="text-sm font-extrabold text-[#101f16]">
                  Create New Bundle Deal
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newBundleTitle.trim()) return;
                    const created: BasketPackage = {
                      id: `bundle-${Date.now().toString().slice(-5)}`,
                      title: newBundleTitle.trim(),
                      badge: newBundleBadge.trim() || 'BUNDLE DEAL',
                      price: Math.max(100, parseInt(newBundlePrice, 10) || 2990),
                      originalPrice: Math.max(100, parseInt(newBundleOrigPrice, 10) || 3750),
                      items: newBundleItems
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                      image: '/assets/aistudio/image_660cf042.png',
                      imageAlt: `${newBundleTitle.trim()} Herbal Bundle`,
                      category: newBundleCategory,
                      description:
                        newBundleDesc.trim() ||
                        'Curated Unani bundle formulation crafted for synergistic daily health.',
                    };
                    const next = [created, ...managedBundles];
                    setManagedBundles(next);
                    saveBundles(next);
                    onUpdateBundles?.(next);
                    setNewBundleTitle('');
                    setNewBundleItems('');
                    setNewBundleDesc('');
                    setStatusMessage({
                      type: 'success',
                      text: `Added bundle deal "${created.title}" to storefront.`,
                    });
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs"
                >
                  <input
                    type="text"
                    required
                    value={newBundleTitle}
                    onChange={(e) => setNewBundleTitle(e.target.value)}
                    placeholder="Bundle Title (e.g. Winter Immunity Pack)"
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                  <select
                    value={newBundleCategory}
                    onChange={(e) => setNewBundleCategory(e.target.value as CategoryFilter)}
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white focus:outline-none focus:border-[#054223]"
                  >
                    <option value="All">All Categories</option>
                    <option value="Digestion">Digestion</option>
                    <option value="Joint Care">Joint Care</option>
                    <option value="Vitality">Vitality</option>
                    <option value="Immunity">Immunity</option>
                    <option value="Dental">Dental</option>
                  </select>
                  <input
                    type="text"
                    value={newBundleBadge}
                    onChange={(e) => setNewBundleBadge(e.target.value)}
                    placeholder="Badge (e.g. BEST VALUE)"
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                  <input
                    type="number"
                    required
                    value={newBundlePrice}
                    onChange={(e) => setNewBundlePrice(e.target.value)}
                    placeholder="Bundle Price (Rs.)"
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                  <input
                    type="number"
                    value={newBundleOrigPrice}
                    onChange={(e) => setNewBundleOrigPrice(e.target.value)}
                    placeholder="Original Price (Rs.)"
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                  <input
                    type="text"
                    value={newBundleItems}
                    onChange={(e) => setNewBundleItems(e.target.value)}
                    placeholder="Included items (comma separated)"
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                  <input
                    type="text"
                    value={newBundleDesc}
                    onChange={(e) => setNewBundleDesc(e.target.value)}
                    placeholder="Short description"
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 text-[#f6c431]" />
                    <span>Add Bundle Deal</span>
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {managedBundles.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-[#dce6de] bg-white p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#f6c431] text-[#101f16]">
                          {b.badge}
                        </span>
                        <h4 className="text-sm font-extrabold text-[#101f16] mt-1.5">
                          {b.title}
                        </h4>
                        <p className="text-xs text-[#707971]">{b.category}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = managedBundles.filter((x) => x.id !== b.id);
                          setManagedBundles(next);
                          saveBundles(next);
                          onUpdateBundles?.(next);
                        }}
                        className="p-1.5 text-[#ba1a1a] hover:bg-[#fff2f2] rounded-lg"
                        title="Delete Bundle"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {b.items.map((it) => (
                        <span
                          key={it}
                          className="text-[11px] px-2 py-0.5 rounded bg-[#f3f8f4] border border-[#dce6de] text-[#054223] font-semibold"
                        >
                          {it}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#edf4f0] text-xs">
                      <div className="flex items-center gap-2">
                        <label className="font-bold text-[#707971]">Price Rs.</label>
                        <input
                          type="number"
                          value={b.price}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10) || 0;
                            const next = managedBundles.map((x) =>
                              x.id === b.id ? { ...x, price: val } : x
                            );
                            setManagedBundles(next);
                            saveBundles(next);
                            onUpdateBundles?.(next);
                          }}
                          className="w-24 px-2 py-1 rounded border border-[#cbd5ce] font-bold text-[#054223] tabular-nums"
                        />
                      </div>
                      <del className="text-[#707971] tabular-nums">
                        Rs. {b.originalPrice.toLocaleString()}
                      </del>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeSection === 'coupons' ? (
            /* =================================================================
               COUPONS MANAGEMENT SECTION
               ================================================================= */
            <div className="p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
              <div className="rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col gap-4">
                <h3 className="text-sm font-extrabold text-[#101f16]">
                  Create Coupon / Discount Code
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const cleanCode = newCouponCode.trim().toUpperCase();
                    if (!cleanCode) return;
                    const created: CouponCode = {
                      id: `cp-${Date.now().toString().slice(-5)}`,
                      code: cleanCode,
                      discountType: newCouponType,
                      value: Math.max(1, parseInt(newCouponValue, 10) || 10),
                      minOrder: Math.max(0, parseInt(newCouponMinOrder, 10) || 0),
                      active: true,
                      description: newCouponDesc.trim() || 'Storefront promotional discount',
                    };
                    const next = [created, ...coupons];
                    setCoupons(next);
                    saveCoupons(next);
                    setNewCouponCode('');
                    setNewCouponDesc('');
                    setStatusMessage({
                      type: 'success',
                      text: `Coupon code ${created.code} created and activated.`,
                    });
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs"
                >
                  <input
                    type="text"
                    required
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value)}
                    placeholder="Code (e.g. EID20)"
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] uppercase focus:outline-none focus:border-[#054223]"
                  />
                  <select
                    value={newCouponType}
                    onChange={(e) =>
                      setNewCouponType(e.target.value as 'percent' | 'flat')
                    }
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white focus:outline-none focus:border-[#054223]"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="flat">Flat Amount (Rs.)</option>
                  </select>
                  <input
                    type="number"
                    required
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    placeholder="Discount Value"
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                  <input
                    type="number"
                    value={newCouponMinOrder}
                    onChange={(e) => setNewCouponMinOrder(e.target.value)}
                    placeholder="Minimum Order (Rs.)"
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                  <input
                    type="text"
                    value={newCouponDesc}
                    onChange={(e) => setNewCouponDesc(e.target.value)}
                    placeholder="Short description"
                    className="px-3 py-2 rounded-lg border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 text-[#f6c431]" />
                    <span>Add Coupon Code</span>
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {coupons.map((cp) => (
                  <div
                    key={cp.id}
                    className="rounded-2xl border border-[#dce6de] bg-white p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-sm font-extrabold text-[#054223] tracking-wider">
                          {cp.code}
                        </span>
                        <p className="text-xs font-bold text-[#101f16] mt-0.5">
                          {cp.discountType === 'percent'
                            ? `${cp.value}% OFF`
                            : `Rs. ${cp.value.toLocaleString()} OFF`}
                        </p>
                        <p className="text-[11px] text-[#707971] mt-0.5">
                          Min order: Rs. {cp.minOrder.toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = coupons.filter((x) => x.id !== cp.id);
                          setCoupons(next);
                          saveCoupons(next);
                        }}
                        className="p-1.5 text-[#ba1a1a] hover:bg-[#fff2f2] rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {cp.description ? (
                      <p className="text-[11px] text-[#404942]">{cp.description}</p>
                    ) : null}
                    <div className="flex items-center justify-between pt-2 border-t border-[#edf4f0]">
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                          cp.active
                            ? 'bg-[#e3f4ec] text-[#054223]'
                            : 'bg-[#f1f4f2] text-[#707971]'
                        }`}
                      >
                        {cp.active ? 'Active' : 'Paused'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = coupons.map((x) =>
                            x.id === cp.id ? { ...x, active: !x.active } : x
                          );
                          setCoupons(next);
                          saveCoupons(next);
                        }}
                        className="text-xs font-bold text-[#054223] hover:underline"
                      >
                        {cp.active ? 'Pause Code' : 'Activate'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeSection === 'orders' ? (
            /* =================================================================
               CUSTOMER ORDERS SECTION (All Website & Guest Orders Saved Here)
               ================================================================= */
            <div className="p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
              {/* Summary Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl border border-[#e3ece5] bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-[#707971] block">
                    Total Saved Orders
                  </span>
                  <span className="text-2xl font-extrabold text-[#101f16] tabular-nums mt-1 block">
                    {orders.length}
                  </span>
                </div>
                <div className="rounded-2xl border border-[#e3ece5] bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-[#707971] block">
                    Awaiting Confirmation
                  </span>
                  <span className="text-2xl font-extrabold text-[#b47b00] tabular-nums mt-1 block">
                    {pendingOrdersCount}
                  </span>
                </div>
                <div className="rounded-2xl border border-[#e3ece5] bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-[#707971] block">
                    Delivered
                  </span>
                  <span className="text-2xl font-extrabold text-[#149e49] tabular-nums mt-1 block">
                    {deliveredOrdersCount}
                  </span>
                </div>
                <div className="rounded-2xl border border-[#e3ece5] bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-[#707971] block">
                    Total Order Value
                  </span>
                  <span className="text-2xl font-extrabold text-[#054223] tabular-nums mt-1 block">
                    Rs. {totalOrdersRevenue.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#edf4f0]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#707971]">Status:</span>
                  {(
                    [
                      'All',
                      'Awaiting Confirmation',
                      'processing',
                      'shipped',
                      'delivered',
                      'cancelled',
                    ] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-colors ${
                        orderStatusFilter === st
                          ? 'bg-[#054223] text-white'
                          : 'bg-[#f2f7f4] text-[#55665c] hover:bg-[#e4efe8]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {/* Mobile Search Orders */}
                <div className="relative md:hidden w-full">
                  <Search className="w-4 h-4 text-[#707971] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={orderSearchTerm}
                    onChange={(e) => setOrderSearchTerm(e.target.value)}
                    placeholder="Search order ID, customer, phone..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-full bg-[#f4faf6] border border-[#d6ebd9] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                  />
                </div>
              </div>

              {/* Orders List */}
              {filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-10 text-center flex flex-col items-center gap-3">
                  <ShoppingCart className="w-10 h-10 text-[#054223]" />
                  <h3 className="text-base font-extrabold text-[#101f16]">
                    {orders.length === 0
                      ? 'No customer orders received yet'
                      : 'No orders match your filter'}
                  </h3>
                  <p className="text-xs text-[#55665c] max-w-md">
                    Whenever a customer places an order via Express Checkout or Cart Checkout, it will automatically save and show up right here.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {filteredOrders.map((order) => {
                    const currentStatus =
                      order.status ?? 'Awaiting Confirmation';
                    return (
                      <div
                        key={order.orderId}
                        className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 shadow-xs flex flex-col gap-4"
                      >
                        {/* Top Header Row */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#edf4f0]">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-sm font-extrabold text-[#054223] bg-[#e3f4ec] px-3 py-1 rounded-full tabular-nums">
                              #{order.orderId}
                            </span>
                            {order.createdAt ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#707971] font-medium">
                                <Clock className="w-3.5 h-3.5" />
                                <span>{order.createdAt}</span>
                              </span>
                            ) : null}
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#fef7df] text-[#7b5800] border border-[#f6c431]/50">
                              {order.paymentMethod}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <label
                              htmlFor={`order-status-${order.orderId}`}
                              className="text-[11px] font-bold text-[#707971]"
                            >
                              Status:
                            </label>
                            <select
                              id={`order-status-${order.orderId}`}
                              value={currentStatus}
                              onChange={(e) => {
                                onUpdateOrderStatus?.(
                                  order.orderId,
                                  e.target.value as OrderReceipt['status']
                                );
                                setStatusMessage({
                                  type: 'success',
                                  text: `Order #${order.orderId} updated to "${e.target.value}".`,
                                });
                              }}
                              className="px-3 py-1.5 rounded-lg border border-[#cbd5ce] bg-[#f8faf8] text-xs font-extrabold text-[#101f16] focus:outline-none focus:border-[#054223]"
                            >
                              <option value="Awaiting Confirmation">
                                Awaiting Confirmation
                              </option>
                              <option value="processing">Processing</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </div>
                        </div>

                        {/* Customer & Items Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                          {/* Customer Delivery Info */}
                          <div className="lg:col-span-5 bg-[#f8faf8] rounded-xl border border-[#e5ede7] p-3.5 flex flex-col gap-1.5 text-xs">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#707971]">
                              Customer &amp; Delivery Address
                            </span>
                            <p className="font-extrabold text-[#101f16] text-sm">
                              {order.customerName}
                            </p>
                            <p className="inline-flex items-center gap-1.5 text-[#054223] font-bold tabular-nums">
                              <Phone className="w-3.5 h-3.5 shrink-0" />
                              <span>{order.phone}</span>
                            </p>
                            <p className="inline-flex items-start gap-1.5 text-[#404942] leading-relaxed">
                              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#707971]" />
                              <span>
                                {order.address}
                                {order.city &&
                                !order.address
                                  .toLowerCase()
                                  .includes(order.city.toLowerCase())
                                  ? `, ${order.city}`
                                  : ''}
                              </span>
                            </p>
                          </div>

                          {/* Ordered Items & Totals */}
                          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
                            <div className="flex flex-col gap-1.5">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#707971]">
                                Ordered Formulations ({order.items.length})
                              </span>
                              <div className="divide-y divide-[#edf4f0] border border-[#edf4f0] rounded-xl overflow-hidden bg-white">
                                {order.items.map((it, idx) => (
                                  <div
                                    key={`${order.orderId}-${it.id}-${idx}`}
                                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <span className="font-bold text-[#101f16] block truncate">
                                        {it.title}
                                      </span>
                                      <span className="text-[11px] text-[#707971]">
                                        {it.packSize ? `${it.packSize} · ` : ''}
                                        Qty: {it.quantity}
                                      </span>
                                    </div>
                                    <span className="font-extrabold text-[#054223] tabular-nums shrink-0">
                                      Rs.{' '}
                                      {(it.price * it.quantity).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#edf4f0] text-xs tabular-nums">
                              <div className="text-[#55665c]">
                                Subtotal: Rs. {order.subtotal.toLocaleString()}{' '}
                                · Delivery:{' '}
                                {order.deliveryFee === 0
                                  ? 'FREE'
                                  : `Rs. ${order.deliveryFee}`}
                              </div>
                              <div className="text-sm font-extrabold text-[#054223]">
                                Total: Rs. {order.total.toLocaleString()}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeSection === 'customers' ? (
            /* =================================================================
               ENHANCED CUSTOMER ANALYTICS & MANAGEMENT + INQUIRIES / SUBSCRIBERS
               ================================================================= */
            <div className="flex flex-col">
              <AdminCustomersEnhanced
                orders={orders}
                managedCustomers={managedCustomers}
                onCustomersChanged={setManagedCustomers}
                darkMode={adminDarkMode}
                actorEmail={actorEmail}
              />
              <div className="px-5 sm:px-8 pb-8 flex flex-col gap-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl border border-[#e3ece5] bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-[#707971] block">
                    Total Customers
                  </span>
                  <span className="text-2xl font-extrabold text-[#101f16] tabular-nums mt-1 block">
                    {customerDirectory.length}
                  </span>
                </div>
                <div className="rounded-2xl border border-[#e3ece5] bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-[#707971] block">
                    Repeat Customers
                  </span>
                  <span className="text-2xl font-extrabold text-[#149e49] tabular-nums mt-1 block">
                    {customerDirectory.filter((c) => c.ordersCount > 1).length}
                  </span>
                </div>
                <div className="rounded-2xl border border-[#e3ece5] bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-[#707971] block">
                    Newsletter Subscribers
                  </span>
                  <span className="text-2xl font-extrabold text-[#054223] tabular-nums mt-1 block">
                    {subscribers.length}
                  </span>
                </div>
                <div className="rounded-2xl border border-[#e3ece5] bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-[#707971] block">
                    Total Customer Spend
                  </span>
                  <span className="text-2xl font-extrabold text-[#054223] tabular-nums mt-1 block">
                    Rs. {totalOrdersRevenue.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Mobile Search Customers */}
              <div className="relative md:hidden">
                <Search className="w-4 h-4 text-[#707971] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={customerSearchTerm}
                  onChange={(e) => setCustomerSearchTerm(e.target.value)}
                  placeholder="Search customer name, phone, city..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-full bg-[#f4faf6] border border-[#d6ebd9] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                />
              </div>

              {filteredCustomers.length === 0 ? (
                <div className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-10 text-center flex flex-col items-center gap-3">
                  <Users className="w-10 h-10 text-[#054223]" />
                  <h3 className="text-base font-extrabold text-[#101f16]">
                    {customerDirectory.length === 0
                      ? 'No customers saved yet'
                      : 'No customers match your search'}
                  </h3>
                  <p className="text-xs text-[#55665c] max-w-md">
                    Customer profiles automatically appear here whenever an order is placed or a user signs in.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredCustomers.map((cust) => (
                    <div
                      key={cust.key}
                      className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-[#e3f4ec] text-[#054223] font-extrabold text-sm flex items-center justify-center shrink-0">
                            {cust.name.trim().charAt(0).toUpperCase() || 'C'}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-[#101f16] truncate">
                              {cust.name}
                            </h3>
                            <p className="inline-flex items-center gap-1 text-xs font-bold text-[#054223] tabular-nums">
                              <Phone className="w-3 h-3" />
                              <span>{cust.phone}</span>
                            </p>
                          </div>
                        </div>

                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#f6c431]/30 text-[#7b5800] tabular-nums shrink-0">
                          {cust.ordersCount} Order{cust.ordersCount === 1 ? '' : 's'}
                        </span>
                      </div>

                      <div className="text-xs text-[#404942] bg-[#f8faf8] rounded-xl border border-[#edf4f0] p-3 flex flex-col gap-1">
                        {cust.email ? (
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="w-3.5 h-3.5 text-[#707971] shrink-0" />
                            <span className="truncate">{cust.email}</span>
                          </div>
                        ) : null}
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#707971] shrink-0 mt-0.5" />
                          <span className="line-clamp-2">
                            {cust.address ? `${cust.address}` : cust.city}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                        <span className="font-extrabold text-[#054223] tabular-nums">
                          Total Spent: Rs. {cust.totalSpent.toLocaleString()}
                        </span>
                        {cust.ordersCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              setOrderSearchTerm(cust.phone !== 'N/A' ? cust.phone : cust.name);
                              setOrderStatusFilter('All');
                              setActiveSection('orders');
                            }}
                            className="inline-flex items-center gap-1 font-bold text-[#054223] hover:underline"
                          >
                            <span>View Orders</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {consultations.length > 0 ? (
                <div className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#101f16] inline-flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#054223]" />
                      <span>
                        Tabib Consultation Bookings ({consultations.length})
                      </span>
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {consultations.map((c) => (
                      <div
                        key={c.bookingRef}
                        className="rounded-xl border border-[#e3ece5] bg-[#f8faf8] p-3.5 flex flex-col gap-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-[#101f16]">
                            {c.patientName}
                          </span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#e3f4ec] text-[#054223] tabular-nums">
                            {c.bookingRef}
                          </span>
                        </div>
                        <div className="font-bold text-[#054223] tabular-nums">
                          {c.phone} · {c.preferredTime}
                        </div>
                        <div className="text-[#404942] font-semibold">
                          Concern: {c.concern}
                        </div>
                        {c.notes ? (
                          <div className="text-[#55665c] bg-white rounded-lg border border-[#e3ece5] p-2">
                            {c.notes}
                          </div>
                        ) : null}
                        {c.createdAt ? (
                          <div className="text-[10px] text-[#707971]">
                            Booked: {c.createdAt}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {inquiries.length > 0 ? (
                <div className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#101f16] inline-flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#054223]" />
                      <span>
                        Customer Messages &amp; Inquiries ({inquiries.length})
                      </span>
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {inquiries.map((inq, idx) => (
                      <div
                        key={`${inq.phone}-${idx}`}
                        className="rounded-xl border border-[#e3ece5] bg-[#f8faf8] p-3.5 flex flex-col gap-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-[#101f16]">
                            {inq.fullName}
                          </span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#fef7df] text-[#7b5800] border border-[#f6c431]/50">
                            {inq.topic}
                          </span>
                        </div>
                        <div className="font-bold text-[#054223] tabular-nums">
                          {inq.phone} · {inq.email}
                        </div>
                        {inq.orderRef ? (
                          <div className="text-[11px] font-bold text-[#404942]">
                            Order Ref: #{inq.orderRef}
                          </div>
                        ) : null}
                        <div className="text-[#404942] bg-white rounded-lg border border-[#e3ece5] p-2 leading-relaxed">
                          {inq.message}
                        </div>
                        {inq.preparedAt ? (
                          <div className="text-[10px] text-[#707971]">
                            Received: {inq.preparedAt}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {subscribers.length > 0 ? (
                <div className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#101f16]">
                      Newsletter Subscribers ({subscribers.length})
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {subscribers.map((email) => (
                      <span
                        key={email}
                        className="text-xs font-semibold px-3 py-1 rounded-full bg-[#f0faf4] border border-[#cbe8dc] text-[#054223]"
                      >
                        {email}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
              </div>
            </div>
          ) : activeSection === 'categories' ? (
            /* =================================================================
               CATEGORIES MANAGEMENT SECTION
               ================================================================= */
            <div className="p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
              {/* Mobile Search Categories */}
              <div className="relative md:hidden">
                <Search className="w-4 h-4 text-[#707971] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={categorySearchTerm}
                  onChange={(e) => setCategorySearchTerm(e.target.value)}
                  placeholder="Search categories..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-full bg-[#f4faf6] border border-[#d6ebd9] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categorySummaries.map((cat) => {
                  const isEditingThis = editingCategoryKey === cat.key;
                  return (
                    <div
                      key={cat.key}
                      className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 shadow-xs flex flex-col gap-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl border border-[#e3ece5] bg-[#f8faf8] p-1.5 flex items-center justify-center shrink-0">
                            <ResilientImage
                              src={cat.sampleImage}
                              alt={cat.title}
                              className="w-full h-full object-contain"
                              fallbackLabel={cat.key}
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#054223] bg-[#e3f4ec] px-2 py-0.5 rounded-full">
                              {cat.key}
                            </span>
                            <h3 className="text-sm sm:text-base font-extrabold text-[#101f16] mt-1 truncate">
                              {cat.title}
                            </h3>
                            <p className="text-xs text-[#707971] line-clamp-1">
                              {cat.subtitle}
                            </p>
                          </div>
                        </div>

                        <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#fef7df] text-[#7b5800] border border-[#f6c431]/50 tabular-nums shrink-0">
                          {cat.productCount} Products
                        </span>
                      </div>

                      {isEditingThis ? (
                        <div className="bg-[#f8faf8] rounded-xl border border-[#dce6de] p-3 flex flex-col gap-2">
                          <input
                            type="text"
                            value={editingCatTitle}
                            onChange={(e) => setEditingCatTitle(e.target.value)}
                            placeholder="Category Title"
                            className="w-full px-3 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs text-[#101f16]"
                          />
                          <input
                            type="text"
                            value={editingCatSubtitle}
                            onChange={(e) => setEditingCatSubtitle(e.target.value)}
                            placeholder="Category Subtitle"
                            className="w-full px-3 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs text-[#101f16]"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingCategoryKey(null)}
                              className="px-3 py-1 rounded-lg border border-[#cbd5ce] text-xs font-bold text-[#404942]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveCategoryMeta(cat.key)}
                              className="px-3 py-1 rounded-lg bg-[#054223] text-white text-xs font-bold"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2 text-center bg-[#f8faf8] rounded-xl border border-[#edf4f0] p-2.5 text-xs tabular-nums">
                          <div>
                            <span className="text-[10px] text-[#707971] block">
                              In Stock
                            </span>
                            <span className="font-extrabold text-[#149e49]">
                              {cat.inStockCount}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#707971] block">
                              On Sale
                            </span>
                            <span className="font-extrabold text-[#b47b00]">
                              {cat.onSaleCount}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#707971] block">
                              Price Range
                            </span>
                            <span className="font-extrabold text-[#101f16]">
                              {cat.productCount > 0
                                ? `Rs. ${cat.minPrice.toLocaleString()}+`
                                : '—'}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setCategoryFilter(cat.key);
                              setActiveSection('products');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <span>View Products</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setNewCategory(cat.key);
                              setNewCategoryLabel(cat.title);
                              setShowAddProductModal(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#f0faf4] hover:bg-[#dff5e8] text-[#054223] border border-[#cbe8dc] text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Product</span>
                          </button>
                        </div>

                        {!isEditingThis ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryKey(cat.key);
                              setEditingCatTitle(cat.title);
                              setEditingCatSubtitle(cat.subtitle);
                            }}
                            className="text-xs font-bold text-[#054223] hover:underline"
                          >
                            Edit Info
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeSection === 'shipping' ? (
            <AdminShippingManager
              orders={orders}
              onUpdateOrderStatus={onUpdateOrderStatus}
              onOrderTrackingUpdated={onOrderTrackingUpdated}
            />
          ) : activeSection === 'returns' ? (
            <AdminReturnsManager />
          ) : (
            /* Main Products Workspace */
            <div className="p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
            {/* Top Toolbar / Category Filter Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#edf4f0]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#707971]">Category:</span>
                {(
                  ['All', 'Digestion', 'Joint Care', 'Vitality', 'Immunity', 'Dental', 'Herbal Oils', 'Raw Herbs'] as const
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                      categoryFilter === cat
                        ? 'bg-[#054223] text-white'
                        : 'bg-[#f2f7f4] text-[#55665c] hover:bg-[#e4efe8]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOnlySaleFilter((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                    onlySaleFilter
                      ? 'bg-[#f6c431] text-[#101f16] border-[#f6c431]'
                      : 'bg-white text-[#55665c] border-[#d6ebd9] hover:bg-[#f8fbf9]'
                  }`}
                >
                  <Percent className="w-3.5 h-3.5" />
                  <span>On Sale ({saleProductsCount})</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveGalleryChanges}
                  disabled={savingGallery}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {savingGallery ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5 text-[#f6c431]" />
                  )}
                  <span>Save Gallery Changes</span>
                </button>
              </div>
            </div>

            {/* Mobile Search input */}
            <div className="md:hidden">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products by title, price, category..."
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#d6ebd9] text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
              />
            </div>

            {/* Two Column Layout: Left Products Selector, Right 4-Slot Gallery + Quick Editor */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Column: Product List Selector */}
              <div className="xl:col-span-5 bg-white rounded-3xl p-4 border border-[#e4f0e8] shadow-xs flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-xs font-bold text-[#101f16]">
                    Select Product to Edit Gallery ({filteredProducts.length})
                  </span>
                  <span className="text-[11px] text-[#707971]">
                    Click item to load
                  </span>
                </div>

                <div className="max-h-[600px] overflow-y-auto flex flex-col gap-2 pr-1">
                  {filteredProducts.map((prod) => {
                    const isSelected = prod.id === selectedProduct?.id;
                    const gallery = resolveProductGallery(prod);
                    const hasDiscount = Boolean(prod.discountPercent && prod.discountPercent > 0);
                    return (
                      <div
                        key={prod.id}
                        className={`p-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                          isSelected
                            ? 'bg-[#054223] text-white border-[#054223] shadow-sm'
                            : 'bg-white text-[#101f16] border-[#edf4f0] hover:border-[#b4ded0]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedProductId(prod.id)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <div className="w-12 h-12 rounded-xl bg-white p-1 border border-[#e4f0e8] shrink-0 flex items-center justify-center overflow-hidden">
                            <ResilientImage
                              src={prod.image}
                              alt={prod.title}
                              className="w-full h-full object-contain"
                              fallbackLabel={prod.title}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold truncate">
                              {prod.title}
                            </p>
                            <span
                              className={`text-[10px] block truncate ${
                                isSelected ? 'text-[#cbe8dc]' : 'text-[#707971]'
                              }`}
                            >
                              {prod.subtitle || prod.categoryLabel}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span
                                className={`text-xs font-extrabold tabular-nums ${
                                  isSelected ? 'text-[#f6c431]' : 'text-[#054223]'
                                }`}
                              >
                                Rs. {prod.price.toLocaleString()}
                              </span>
                              {hasDiscount ? (
                                <span
                                  className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded ${
                                    isSelected
                                      ? 'bg-[#f6c431] text-[#101f16]'
                                      : 'bg-[#fee8e8] text-[#ba1a1a]'
                                  }`}
                                >
                                  {prod.discountPercent}% OFF
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </button>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span
                            className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded tabular-nums ${
                              isSelected
                                ? 'bg-[#f6c431] text-[#101f16]'
                                : 'bg-[#e3f4ec] text-[#054223]'
                            }`}
                          >
                            {gallery.length}/4 Photos
                          </span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <button
                              type="button"
                              onClick={() => setEditingProduct(prod)}
                              className={`text-[10px] font-bold underline ${
                                isSelected ? 'text-white' : 'text-[#054223]'
                              }`}
                            >
                              Edit
                            </button>
                            <span
                              className={`text-[10px] ${
                                isSelected ? 'text-white/50' : 'text-[#cbd5ce]'
                              }`}
                            >
                              &bull;
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setProductToDelete(prod);
                              }}
                              className={`text-[10px] font-bold flex items-center gap-0.5 transition-colors ${
                                isSelected
                                  ? 'text-[#fca5a5] hover:text-white'
                                  : 'text-[#ba1a1a] hover:text-[#900]'
                              }`}
                              title={`Remove ${prod.title}`}
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: 4-Slot Gallery Workspace */}
              {selectedProduct ? (
                <div className="xl:col-span-7 bg-white rounded-3xl p-5 border border-[#e4f0e8] shadow-xs flex flex-col gap-5">
                  {/* Live Preview Stage */}
                  <div className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-4 flex flex-col md:flex-row gap-4 items-center">
                    <div className="relative group w-40 h-40 rounded-xl bg-white border border-[#dce6de] p-2 flex items-center justify-center overflow-hidden shrink-0">
                      {activePreview?.imageUrl ? (
                        <>
                          <ResilientImage
                            src={activePreview.imageUrl}
                            alt={activePreview.altText || selectedProduct.title}
                            className="w-full h-full object-contain cursor-zoom-in"
                            fallbackLabel={selectedProduct.title}
                          />
                          <button
                            type="button"
                            onClick={() => setZoomImageSrc(activePreview.imageUrl)}
                            className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white"
                            aria-label="Zoom image"
                          >
                            <ZoomIn className="w-6 h-6 drop-shadow-md" />
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-[#707971]">No Preview</span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#054223] uppercase">
                          Gallery Preview &bull; {draftImages.length}/4 Slots
                        </span>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(selectedProduct)}
                            className="text-xs font-bold text-[#054223] hover:underline"
                          >
                            Edit Pricing &amp; Details
                          </button>
                          <span className="text-[#cbd5ce]">&bull;</span>
                          <button
                            type="button"
                            onClick={() => setProductToDelete(selectedProduct)}
                            className="text-xs font-bold text-[#ba1a1a] hover:underline flex items-center gap-1"
                            title="Remove this product from catalog"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove Product</span>
                          </button>
                        </div>
                      </div>

                      <h4 className="text-base font-extrabold text-[#101f16]">
                        {selectedProduct.title} {selectedProduct.subtitle}
                      </h4>

                      {/* Quick Stock Count & Status Bar */}
                      <div className="flex flex-wrap items-center gap-2 py-1.5 px-2.5 rounded-xl bg-white border border-[#dce6de] text-xs">
                        <span className="font-bold text-[#404942]">Stock:</span>
                        <div className="inline-flex items-center border border-[#cbd5ce] rounded-lg">
                          <button
                            type="button"
                            onClick={() => {
                              const nextCount = Math.max(
                                0,
                                (selectedProduct.stockCount ?? 20) - 1
                              );
                              onUpdateProduct?.({
                                ...selectedProduct,
                                stockCount: nextCount,
                                stockStatus:
                                  nextCount === 0
                                    ? 'upcoming'
                                    : nextCount <= 5
                                    ? 'low-stock'
                                    : 'in-stock',
                              });
                            }}
                            className="p-1 text-[#054223] hover:bg-[#e3f1e6]"
                            aria-label="Decrease stock"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 font-extrabold tabular-nums text-[#101f16]">
                            {selectedProduct.stockCount ?? 24}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const nextCount =
                                (selectedProduct.stockCount ?? 20) + 1;
                              onUpdateProduct?.({
                                ...selectedProduct,
                                stockCount: nextCount,
                                stockStatus:
                                  nextCount <= 5 ? 'low-stock' : 'in-stock',
                              });
                            }}
                            className="p-1 text-[#054223] hover:bg-[#e3f1e6]"
                            aria-label="Increase stock"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-[11px] font-bold text-[#054223]">
                          ({selectedProduct.stockStatus ?? 'in-stock'})
                        </span>
                      </div>

                      {/* Thumbnails row */}
                      <div className="grid grid-cols-4 gap-2 mt-1">
                        {draftImages.map((img, idx) => (
                          <button
                            key={`gallery-thumb-${idx}`}
                            type="button"
                            onClick={() => setPreviewIdx(idx)}
                            className={`aspect-square rounded-lg p-1 bg-white border transition-all flex items-center justify-center overflow-hidden ${
                              previewIdx === idx
                                ? 'border-[#054223] ring-2 ring-[#054223]/20'
                                : 'border-[#dce6de] hover:border-[#b4ded0]'
                            }`}
                          >
                            {img.imageUrl ? (
                              <ResilientImage
                                src={img.imageUrl}
                                alt={`Thumbnail ${idx + 1}`}
                                className="w-full h-full object-contain"
                                fallbackLabel={`#${idx + 1}`}
                              />
                            ) : (
                              <span className="text-[10px] text-[#707971]">
                                Slot {idx + 1}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 4 Multi-Image Slots Grid */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-extrabold text-[#101f16]">
                        Gallery Slots (Up to 4 Images)
                      </h4>
                      <div className="flex items-center gap-2">
                        {draftImages.length < 4 ? (
                          <>
                            <button
                              type="button"
                              onClick={() => multiFileInputRef.current?.click()}
                              className="text-xs font-bold text-[#054223] hover:underline flex items-center gap-1"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload Photo(s)</span>
                            </button>
                            <input
                              ref={multiFileInputRef}
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={(e) => handleUploadMultiFiles(e.target.files)}
                              className="hidden"
                            />
                            <span className="text-[#cbd5ce]">|</span>
                            <button
                              type="button"
                              onClick={handleAddEmptyUrlSlot}
                              className="text-xs font-bold text-[#054223] hover:underline flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add URL Slot</span>
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {draftImages.map((slot, idx) => (
                        <div
                          key={`slot-card-${idx}`}
                          className={`rounded-2xl border p-3 flex flex-col gap-2.5 transition-all bg-[#fafdfb] ${
                            slot.isMain
                              ? 'border-[#054223] shadow-xs ring-1 ring-[#054223]/20'
                              : 'border-[#dce6de]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#101f16] flex items-center gap-1.5">
                              <span>Slot #{idx + 1}</span>
                              {slot.isMain ? (
                                <span className="bg-[#f6c431] text-[#101f16] text-[10px] font-extrabold px-1.5 py-0.2 rounded">
                                  Primary Cover
                                </span>
                              ) : null}
                            </span>

                            <div className="flex items-center gap-1.5">
                              {!slot.isMain ? (
                                <button
                                  type="button"
                                  onClick={() => handleSetMainSlot(idx)}
                                  className="text-[11px] font-bold text-[#054223] hover:underline"
                                >
                                  Make Cover
                                </button>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => handleDeleteSlot(idx)}
                                className="p-1 text-[#707971] hover:text-[#ba1a1a]"
                                aria-label="Delete slot"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="w-14 h-14 rounded-lg bg-white border border-[#dce6de] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                              {slot.imageUrl ? (
                                <ResilientImage
                                  src={slot.imageUrl}
                                  alt={slot.altText || `Slot ${idx + 1}`}
                                  className="w-full h-full object-contain"
                                  fallbackLabel={`#${idx + 1}`}
                                />
                              ) : (
                                <ImagePlus className="w-5 h-5 text-[#809187]" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                              <input
                                type="url"
                                value={slot.imageUrl}
                                onChange={(e) =>
                                  handleSlotUrlChange(idx, e.target.value)
                                }
                                placeholder="Paste Image URL"
                                className="w-full px-2.5 py-1 text-xs rounded-lg border border-[#cbd5ce] bg-white text-[#101f16] focus:outline-none focus:border-[#054223]"
                              />

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => fileInputRefs.current[idx]?.click()}
                                  disabled={uploadingSlot === idx}
                                  className="text-[11px] font-bold text-[#054223] hover:underline flex items-center gap-1"
                                >
                                  {uploadingSlot === idx ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Upload className="w-3 h-3" />
                                  )}
                                  <span>
                                    {slot.imageUrl ? 'Replace Photo' : 'Upload'}
                                  </span>
                                </button>
                                <input
                                  ref={(el) => {
                                    fileInputRefs.current[idx] = el;
                                  }}
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) =>
                                    handleReplaceSlotFile(
                                      idx,
                                      e.target.files?.[0] ?? null
                                    )
                                  }
                                  className="hidden"
                                />
                              </div>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={slot.altText}
                            onChange={(e) =>
                              handleSlotAltChange(idx, e.target.value)
                            }
                            placeholder="Image Alt Description"
                            className="w-full px-2.5 py-1 text-[11px] rounded-lg border border-[#dce6de] bg-white text-[#55665c] focus:outline-none focus:border-[#054223]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Save Gallery Changes Button */}
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveGalleryChanges}
                      disabled={savingGallery}
                      className="px-6 py-2.5 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold shadow-md transition-all flex items-center gap-2 disabled:opacity-60"
                    >
                      {savingGallery ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#f6c431]" />
                      ) : (
                        <Save className="w-4 h-4 text-[#f6c431]" />
                      )}
                      <span>Save Gallery to Storefront</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          )}
        </main>
      </div>

      {/* =====================================================================
          MODAL 1: ADD NEW PRODUCT FORM
          ===================================================================== */}
      {showAddProductModal ? (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 flex flex-col gap-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#e4f0e8]">
              <div>
                <h3 className="text-lg font-extrabold text-[#101f16]">
                  Add New Unani Product
                </h3>
                <p className="text-xs text-[#707971]">
                  Create a new formulation that immediately publishes to your live store catalog.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddProductModal(false)}
                className="p-1.5 rounded-full hover:bg-[#f1faf5] text-[#707971]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewProduct} className="flex flex-col gap-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Product Title *</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Majoon-e-Khas Special"
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Subtitle / Specification</label>
                  <input
                    type="text"
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    placeholder="e.g. Pure Honey &amp; Saffron Blend"
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Sale Price (Rs.) *</label>
                  <input
                    type="number"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Original Price (Rs.)</label>
                  <input
                    type="number"
                    value={newOrigPrice}
                    onChange={(e) => setNewOrigPrice(e.target.value)}
                    placeholder="Optional for discount"
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Discount %</label>
                  <input
                    type="number"
                    value={newDiscount}
                    onChange={(e) => setNewDiscount(e.target.value)}
                    placeholder="e.g. 20"
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Category *</label>
                  <select
                    value={newCategory}
                    onChange={(e) => {
                      const val = e.target.value as CategoryFilter;
                      setNewCategory(val);
                      setNewCategoryLabel(
                        val === 'Digestion'
                          ? 'Digestive &amp; Gut Health'
                          : val === 'Joint Care'
                          ? 'Joints, Muscle &amp; Pain Relief'
                          : val === 'Vitality'
                          ? "Men's Vitality &amp; Energy"
                          : val === 'Immunity'
                          ? 'Immunity &amp; Respiratory'
                          : val === 'Dental'
                          ? 'Oral &amp; Dental Care'
                          : val
                      );
                    }}
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223] bg-white"
                  >
                    <option value="Digestion">Digestion</option>
                    <option value="Joint Care">Joint Care</option>
                    <option value="Vitality">Vitality</option>
                    <option value="Immunity">Immunity</option>
                    <option value="Dental">Dental</option>
                    <option value="Herbal Oils">Herbal Oils</option>
                    <option value="Raw Herbs">Raw Herbs</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Pack Size</label>
                  <input
                    type="text"
                    value={newPackSize}
                    onChange={(e) => setNewPackSize(e.target.value)}
                    placeholder="e.g. 250g Jar / 500ml Bottle"
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-bold text-[#101f16]">Primary Image URL</label>
                <input
                  type="url"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-bold text-[#101f16]">Ingredients (comma separated)</label>
                <input
                  type="text"
                  value={newIngredients}
                  onChange={(e) => setNewIngredients(e.target.value)}
                  placeholder="Ajwain, Saunf, Gond Kateera..."
                  className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-bold text-[#101f16]">Description</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Stock Status</label>
                  <select
                    value={newStockStatus}
                    onChange={(e) =>
                      setNewStockStatus(
                        e.target.value as 'in-stock' | 'low-stock' | 'upcoming'
                      )
                    }
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223] bg-white"
                  >
                    <option value="in-stock">In Stock</option>
                    <option value="low-stock">Low Stock</option>
                    <option value="upcoming">Upcoming Formulation</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Stock Quantity (Units)</label>
                  <input
                    type="number"
                    min={0}
                    value={newStockCount}
                    onChange={(e) => setNewStockCount(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>
              </div>

              <AdminProductAdvancedFields
                values={newAdvanced}
                allProducts={products}
                onChange={setNewAdvanced}
              />

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#edf4f0]">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#707971] hover:bg-[#f1faf5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold shadow-md transition-all"
                >
                  Create &amp; Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* =====================================================================
          MODAL 2: QUICK EDIT PRODUCT FORM
          ===================================================================== */}
      {editingProduct ? (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 flex flex-col gap-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#e4f0e8]">
              <div>
                <h3 className="text-base font-extrabold text-[#101f16]">
                  Edit Product Details
                </h3>
                <span className="text-xs text-[#707971]">
                  {editingProduct.title} ({editingProduct.id})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-full hover:bg-[#f1faf5] text-[#707971]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProductDetails} className="flex flex-col gap-3 text-xs">
              <div className="flex flex-col gap-1">
                <label className="font-bold text-[#101f16]">Title</label>
                <input
                  type="text"
                  value={editingProduct.title}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, title: e.target.value })
                  }
                  className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-bold text-[#101f16]">Subtitle</label>
                <input
                  type="text"
                  value={editingProduct.subtitle || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, subtitle: e.target.value })
                  }
                  className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Sale Price (Rs.)</label>
                  <input
                    type="number"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Original Price (Rs.)</label>
                  <input
                    type="number"
                    value={editingProduct.originalPrice || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        originalPrice: e.target.value
                          ? parseInt(e.target.value, 10)
                          : undefined,
                      })
                    }
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Discount %</label>
                  <input
                    type="number"
                    value={editingProduct.discountPercent || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        discountPercent: e.target.value
                          ? parseInt(e.target.value, 10)
                          : undefined,
                      })
                    }
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Pack Size</label>
                  <input
                    type="text"
                    value={editingProduct.packSize || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        packSize: e.target.value,
                      })
                    }
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Stock Status</label>
                  <select
                    value={editingProduct.stockStatus || 'in-stock'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stockStatus: e.target.value as 'in-stock' | 'low-stock' | 'upcoming',
                      })
                    }
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223] bg-white"
                  >
                    <option value="in-stock">In Stock</option>
                    <option value="low-stock">Low Stock</option>
                    <option value="upcoming">Upcoming Formulation</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-[#101f16]">Stock Quantity (Units)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.stockCount ?? 24}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stockCount: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
                  />
                </div>
              </div>

              <AdminProductAdvancedFields
                values={{
                  productType:
                    editingProduct.productType ||
                    (editingProduct.isDigital ? 'digital' : 'simple'),
                  subcategory: editingProduct.subcategory || '',
                  sku: editingProduct.sku || '',
                  barcode: editingProduct.barcode || '',
                  tags: editingProduct.tags || [],
                  relatedProductIds: editingProduct.relatedProductIds || [],
                  galleryUrls: (editingProduct.gallery || []).filter(
                    (url) => url !== editingProduct.image
                  ),
                  videoUrls: editingProduct.videoUrls || [],
                  variations: editingProduct.variations || [],
                  isFeatured: Boolean(editingProduct.isFeatured),
                  isDigital: Boolean(
                    editingProduct.isDigital ||
                      editingProduct.productType === 'digital'
                  ),
                  digitalFileName: editingProduct.digitalFileName || '',
                  digitalDownloadUrl: editingProduct.digitalDownloadUrl || '',
                }}
                allProducts={products}
                excludeProductId={editingProduct.id}
                onChange={(next) =>
                  setEditingProduct({
                    ...editingProduct,
                    productType: next.productType,
                    subcategory: next.subcategory || undefined,
                    sku: next.sku || undefined,
                    barcode: next.barcode || undefined,
                    tags: next.tags,
                    relatedProductIds: next.relatedProductIds,
                    gallery: Array.from(
                      new Set(
                        [editingProduct.image, ...next.galleryUrls].filter(
                          Boolean
                        )
                      )
                    ),
                    videoUrls: next.videoUrls,
                    variations: next.variations,
                    isFeatured: next.isFeatured,
                    isDigital: next.isDigital,
                    digitalFileName: next.digitalFileName || undefined,
                    digitalDownloadUrl: next.digitalDownloadUrl || undefined,
                  })
                }
              />

              <div className="flex items-center justify-between pt-3 border-t border-[#edf4f0]">
                <button
                  type="button"
                  onClick={() => {
                    const p = editingProduct;
                    setEditingProduct(null);
                    setProductToDelete(p);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-[#ba1a1a] hover:bg-[#fff2f2] flex items-center gap-1.5 transition-colors"
                  title="Remove this product from store"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Product</span>
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-[#707971] hover:bg-[#f1faf5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold shadow-md transition-all"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* =====================================================================
          MODAL 3: IMAGE ZOOM PREVIEW
          ===================================================================== */}
      {zoomImageSrc ? (
        <div
          onClick={() => setZoomImageSrc(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <div className="max-w-2xl max-h-[85vh] bg-white p-2 rounded-2xl shadow-2xl overflow-hidden">
            <ResilientImage
              src={zoomImageSrc}
              alt="Zoomed Product View"
              className="w-full h-full max-h-[80vh] object-contain"
            />
          </div>
        </div>
      ) : null}

      {/* =====================================================================
          MODAL 4: CONFIRM REMOVE PRODUCT
          ===================================================================== */}
      {productToDelete ? (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 flex flex-col gap-4 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-[#fff2f2] text-[#ba1a1a] flex items-center justify-center mx-auto border border-[#f5c2c2]">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center flex flex-col gap-1.5">
              <h3 className="text-lg font-extrabold text-[#101f16]">
                Remove Product?
              </h3>
              <p className="text-xs text-[#526359] leading-relaxed">
                Are you sure you want to remove <span className="font-extrabold text-[#101f16]">&quot;{productToDelete.title}&quot;</span>? This will permanently delete it from your live online storefront and database.
              </p>
            </div>

            <div className="flex items-center gap-3 mt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setProductToDelete(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#cbd5ce] text-xs font-bold text-[#55665c] hover:bg-[#f8faf8] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-[#ba1a1a] hover:bg-[#991515] text-white text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{isDeleting ? 'Removing...' : 'Confirm Remove'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
