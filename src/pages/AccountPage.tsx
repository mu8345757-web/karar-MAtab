import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileText,
  Images,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import { AccountReturnsTab } from '../components/AccountReturnsTab';
import { AdminProductGalleryManager } from '../components/AdminProductGalleryManager';
import { FormInput } from '../components/FormInput';
import {
  InvoiceModal,
  downloadInvoiceDocument,
} from '../components/InvoiceModal';
import { PageBanner } from '../components/PageBanner';
import { ResilientImage } from '../components/ResilientImage';
import { ALL_PRODUCTS } from '../data/catalog';
import {
  requestEmailChangeWithSupabase,
  updatePasswordWithSupabase,
  validateEmail,
  validatePhone,
} from '../services/api';
import {
  computeReorderPlan,
  evaluatePasswordStrength,
  getOrCreateInvoiceForOrder,
  validateAndComputeReorder,
} from '../services/accountService';
import {
  COUNTRIES_AND_PROVINCES,
  PROVINCE_CITY_MAP,
  findShipmentForOrderOrTracking,
  normalizeDeliveryStatus,
} from '../services/shippingService';
import type {
  AccountTab,
  BasketPackage,
  CartItem,
  CustomerAddress,
  CustomerProfile,
  InvoiceRecord,
  OrderReceipt,
  Product,
  ProductImageRecord,
} from '../types';

interface AccountPageProps {
  initialTab?: AccountTab;
  profile: CustomerProfile;
  addresses: CustomerAddress[];
  orders: OrderReceipt[];
  allOrdersForAdmin?: OrderReceipt[];
  products?: Product[];
  bundles?: BasketPackage[];
  onUpdateProfile: (next: CustomerProfile) => void;
  onAddAddress: (addr: Omit<CustomerAddress, 'id'>) => void;
  onUpdateAddress?: (id: string, addr: Omit<CustomerAddress, 'id'>) => void;
  onDeleteAddress: (id: string) => void;
  onSetDefaultAddress: (id: string) => void;
  onSetDefaultBillingAddress?: (id: string) => void;
  onReorderItems?: (items: CartItem[]) => void;
  onOpenOrderConfirmation: (orderId: string) => void;
  onTrackOrder?: (orderId: string) => void;
  onAdminClaimed?: () => Promise<void> | void;
  onSaveProductGallery?: (
    productId: string,
    images: ProductImageRecord[]
  ) => void;
  onUpdateProduct?: (product: Product) => void;
  onAddNewProduct?: (product: Product) => void;
  onDeleteProduct?: (productId: string) => void;
  onUpdateBundles?: (bundles: BasketPackage[]) => void;
  onUpdateOrderStatus?: (orderId: string, status: OrderReceipt['status']) => void;
  onRefreshSale?: () => Promise<void> | void;
  onOpenAdmin?: () => void;
  recoveryMode?: boolean;
  onRecoveryCompleted?: () => void;
  onSignOut: () => void;
  onGoToLogin: () => void;
  onBackHome: () => void;
}

const ORDERS_PER_PAGE = 5;

export const AccountPage: React.FC<AccountPageProps> = ({
  initialTab = 'dashboard',
  profile,
  addresses,
  orders,
  allOrdersForAdmin,
  products = ALL_PRODUCTS,
  bundles,
  onUpdateProfile,
  onAddAddress,
  onUpdateAddress,
  onDeleteAddress,
  onSetDefaultAddress,
  onSetDefaultBillingAddress,
  onReorderItems,
  onOpenOrderConfirmation,
  onTrackOrder,
  onAdminClaimed = () => {},
  onSaveProductGallery = () => {},
  onUpdateProduct,
  onAddNewProduct,
  onDeleteProduct,
  onUpdateBundles,
  onUpdateOrderStatus,
  onRefreshSale,
  onOpenAdmin,
  recoveryMode = false,
  onRecoveryCompleted,
  onSignOut,
  onGoToLogin,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRecord | null>(null);
  const [selectedOrderDetail, setSelectedOrderDetail] =
    useState<OrderReceipt | null>(null);
  const [confirmDeleteAddr, setConfirmDeleteAddr] =
    useState<CustomerAddress | null>(null);
  const [reorderToast, setReorderToast] = useState<string | null>(null);

  // Orders search/filter/pagination
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderPage, setOrderPage] = useState(1);

  // Embedded track search
  const [trackQuery, setTrackQuery] = useState(orders[0]?.orderId ?? '');

  // Profile form state
  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [city, setCity] = useState(profile.city);
  const [preferredMizaj, setPreferredMizaj] = useState(profile.preferredMizaj);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(profile.dateOfBirth ?? '');
  const [gender, setGender] = useState<CustomerProfile['gender']>(
    profile.gender ?? ''
  );
  const [profileTouched, setProfileTouched] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);

  // Address form state (Add / Edit)
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrLabel, setAddrLabel] = useState<CustomerAddress['label']>('Home');
  const [addrName, setAddrName] = useState(profile.fullName);
  const [addrPhone, setAddrPhone] = useState(profile.phone);
  const [addrCountry, setAddrCountry] = useState('Pakistan');
  const [addrProvince, setAddrProvince] = useState('Punjab');
  const [addrCity, setAddrCity] = useState(profile.city || 'Lahore');
  const [addrPostalCode, setAddrPostalCode] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrDefaultShipping, setAddrDefaultShipping] = useState(
    addresses.length === 0
  );
  const [addrDefaultBilling, setAddrDefaultBilling] = useState(
    addresses.length === 0
  );
  const [addrTouched, setAddrTouched] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwdTouched, setPwdTouched] = useState<Record<string, boolean>>({});
  const [pwdSavedMsg, setPwdSavedMsg] = useState<string | null>(null);
  const [pwdErrorMsg, setPwdErrorMsg] = useState<string | null>(null);
  const [isUpdatingPwd, setIsUpdatingPwd] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setFullName(profile.fullName);
    setEmail(profile.email);
    setPhone(profile.phone);
    setCity(profile.city);
    setPreferredMizaj(profile.preferredMizaj);
    setAvatarUrl(profile.avatarUrl ?? '');
    setDateOfBirth(profile.dateOfBirth ?? '');
    setGender(profile.gender ?? '');
  }, [profile]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  // Dashboard Stats
  const stats = useMemo(() => {
    let pending = 0;
    let completed = 0;
    let cancelled = 0;
    orders.forEach((o) => {
      const s = normalizeDeliveryStatus(o.status);
      if (s === 'Delivered') completed += 1;
      else if (s === 'Cancelled') cancelled += 1;
      else pending += 1;
    });
    return {
      total: orders.length,
      pending,
      completed,
      cancelled,
    };
  }, [orders]);

  // Filtered + Paginated Orders
  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const statusNorm = normalizeDeliveryStatus(o.status);
      const statusOk =
        orderStatusFilter === 'All' || statusNorm === orderStatusFilter;
      if (!statusOk) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        (o.trackingNumber ?? '').toLowerCase().includes(q) ||
        o.items.some((it) => it.title.toLowerCase().includes(q))
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const totalOrderPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / ORDERS_PER_PAGE)
  );
  const paginatedOrders = useMemo(() => {
    const safePage = Math.min(orderPage, totalOrderPages);
    const start = (safePage - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, orderPage, totalOrderPages]);

  const invoices = useMemo(
    () => orders.map((o) => getOrCreateInvoiceForOrder(o)),
    [orders]
  );

  const trackedMatch = useMemo(() => {
    const q = trackQuery.trim().replace(/^#/, '').toUpperCase();
    if (!q) return orders[0] ?? null;
    const shp = findShipmentForOrderOrTracking(q);
    return (
      orders.find(
        (o) =>
          o.orderId.trim().replace(/^#/, '').toUpperCase() === q ||
          (o.trackingNumber ?? '').trim().toUpperCase() === q ||
          (shp && o.orderId.toUpperCase() === shp.orderId.toUpperCase())
      ) ?? null
    );
  }, [orders, trackQuery]);

  const trackedShipment = useMemo(
    () =>
      trackedMatch
        ? findShipmentForOrderOrTracking(
            trackedMatch.trackingNumber || trackedMatch.orderId
          )
        : null,
    [trackedMatch]
  );

  // Handlers
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setProfileErrorMsg('Profile picture must be PNG, JPG, or WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileErrorMsg('Profile picture must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        setProfileErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const profileNameError = !fullName.trim() ? 'Full name is required.' : null;
  const profileEmailError = validateEmail(email);
  const profilePhoneError = phone.trim() ? validatePhone(phone) : null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileTouched(true);
    setProfileSavedMsg(null);
    setProfileErrorMsg(null);
    if (profileNameError || profileEmailError || profilePhoneError) return;

    const emailChanged =
      profile.email.trim().toLowerCase() !== email.trim().toLowerCase();

    let pendingEmail: string | undefined;
    if (emailChanged && profile.isSignedIn) {
      const verify = await requestEmailChangeWithSupabase(email.trim());
      if (verify.error) {
        setProfileErrorMsg(
          `Could not send email verification: ${verify.error}`
        );
      } else {
        pendingEmail = email.trim();
      }
    }

    onUpdateProfile({
      ...profile,
      fullName: fullName.trim(),
      email: emailChanged && pendingEmail ? profile.email : email.trim(),
      pendingEmail,
      phone: phone.trim(),
      city,
      preferredMizaj,
      avatarUrl: avatarUrl || undefined,
      dateOfBirth: dateOfBirth || undefined,
      gender: gender || undefined,
    });
    setProfileSavedMsg(
      pendingEmail
        ? `Profile saved! A verification link has been sent to ${pendingEmail} to confirm your new email address.`
        : 'Your profile details have been updated.'
    );
  };

  const resetAddrForm = () => {
    setEditingAddrId(null);
    setAddrLabel('Home');
    setAddrName(profile.fullName);
    setAddrPhone(profile.phone);
    setAddrCountry('Pakistan');
    setAddrProvince('Punjab');
    setAddrCity(profile.city || 'Lahore');
    setAddrPostalCode('');
    setAddrStreet('');
    setAddrDefaultShipping(addresses.length === 0);
    setAddrDefaultBilling(addresses.length === 0);
    setAddrTouched(false);
    setShowAddrForm(false);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    setAddrTouched(true);
    if (!addrName.trim() || validatePhone(addrPhone) || !addrStreet.trim()) {
      return;
    }
    const payload: Omit<CustomerAddress, 'id'> = {
      label: addrLabel,
      recipientName: addrName.trim(),
      phone: addrPhone.trim(),
      country: addrCountry,
      province: addrProvince,
      city: addrCity,
      postalCode: addrPostalCode.trim(),
      streetAddress: addrStreet.trim(),
      isDefault: addrDefaultShipping,
      isDefaultShipping: addrDefaultShipping,
      isDefaultBilling: addrDefaultBilling,
    };

    if (editingAddrId && onUpdateAddress) {
      onUpdateAddress(editingAddrId, payload);
    } else {
      onAddAddress(payload);
    }
    resetAddrForm();
  };

  const handleReorder = async (order: OrderReceipt) => {
    const plan = await validateAndComputeReorder(order, products);
    if (plan.addedItems.length === 0) {
      setReorderToast(
        `No items from Order #${order.orderId} are currently available in stock.`
      );
      setTimeout(() => setReorderToast(null), 4000);
      return;
    }
    onReorderItems?.(plan.addedItems.map((x) => x.item));
    const parts: string[] = [
      `Added ${plan.addedItems.length} item(s) to cart at current live prices`,
    ];
    if (plan.priceChangedCount > 0) {
      parts.push(`(${plan.priceChangedCount} updated price)`);
    }
    if (plan.skippedItems.length > 0) {
      parts.push(`${plan.skippedItems.length} out-of-stock skipped`);
    }
    setReorderToast(parts.join(' · '));
    setTimeout(() => setReorderToast(null), 4500);
  };

  // Password validation
  const currPwdError = recoveryMode
    ? null
    : !currentPassword
      ? 'Current password is required.'
      : currentPassword.length < 6
        ? 'Enter at least 6 characters.'
        : null;
  const pwdEval = evaluatePasswordStrength(newPassword);
  const confirmPwdError = !confirmNewPassword
    ? 'Please confirm your new password.'
    : confirmNewPassword !== newPassword
    ? 'New passwords do not match.'
    : null;

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdTouched({ current: !recoveryMode, next: true, confirm: true });
    setPwdSavedMsg(null);
    setPwdErrorMsg(null);
    if (currPwdError || pwdEval.error || confirmPwdError) return;

    setIsUpdatingPwd(true);
    try {
      const res = await updatePasswordWithSupabase(
        profile.email,
        currentPassword,
        newPassword,
        { skipCurrentPassword: recoveryMode }
      );
      if (res.error) {
        setPwdErrorMsg(res.error);
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwdTouched({});
      setPwdSavedMsg('Your account password has been changed securely.');
      onRecoveryCompleted?.();
    } finally {
      setIsUpdatingPwd(false);
    }
  };

  const sidebarItems: Array<{
    id: AccountTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: 'My Orders', icon: <Package className="w-4 h-4" />, badge: orders.length },
    { id: 'track', label: 'Track Orders', icon: <Truck className="w-4 h-4" /> },
    { id: 'invoices', label: 'My Invoices', icon: <FileText className="w-4 h-4" /> },
    { id: 'addresses', label: 'My Addresses', icon: <MapPin className="w-4 h-4" /> },
    { id: 'profile', label: 'My Profile', icon: <User className="w-4 h-4" /> },
    { id: 'password', label: 'Change Password', icon: <KeyRound className="w-4 h-4" /> },
    { id: 'returns', label: 'Returns & Refunds', icon: <RotateCcw className="w-4 h-4" /> },
    { id: 'reorder', label: 'Reorder', icon: <RefreshCw className="w-4 h-4" /> },
  ];

  if (profile.role === 'admin' || onOpenAdmin) {
    sidebarItems.push({
      id: 'admin',
      label: 'Admin Panel',
      icon: <Images className="w-4 h-4" />,
    });
  }

  return (
    <div className="w-full bg-[#f8faf8] flex-1">
      <PageBanner
        title="My Karar Matab Account"
        subtitle={
          profile.isSignedIn
            ? `Welcome back, ${profile.fullName || profile.email}`
            : 'Manage your orders, tracking, invoices, addresses, returns & profile'
        }
        breadcrumbs={[{ label: 'My Account' }]}
        onBackHome={onBackHome}
      />

      {reorderToast ? (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-[#054223] text-white px-4 py-3 text-xs font-bold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#f6c431] shrink-0" />
          <span>{reorderToast}</span>
        </div>
      ) : null}

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        {!profile.isSignedIn ? (
          <div className="mb-6 rounded-xl border border-[#e5dcb8] bg-[#f3edd6] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#101f16] font-semibold">
              Sign in with your email to access your orders, invoices, tracking, and returns securely.
            </p>
            <button
              type="button"
              onClick={onGoToLogin}
              className="px-4 py-2 rounded-md bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold whitespace-nowrap"
            >
              Go to Sign In
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Navigation (10 Links) */}
          <aside className="lg:col-span-3 rounded-2xl bg-white border border-[#dce6de] p-3 flex flex-col gap-2 lg:sticky lg:top-24">
            <div className="hidden lg:flex items-center gap-3 p-3 border-b border-[#e3ece5] mb-1">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  className="w-11 h-11 rounded-full object-cover border border-[#cbe8dc] shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#e3f1e6] text-[#054223] flex items-center justify-center font-extrabold text-sm shrink-0">
                  {(profile.fullName || profile.email || 'K')
                    .charAt(0)
                    .toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#101f16] truncate">
                  {profile.fullName || 'Guest Member'}
                </p>
                <p className="text-[11px] text-[#707971] truncate">
                  {profile.email || 'Local Session'}
                </p>
              </div>
            </div>

            <nav
              aria-label="Customer account navigation"
              className="flex lg:flex-col overflow-x-auto no-scrollbar gap-1"
            >
              {sidebarItems.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (tab.id === 'admin' && onOpenAdmin) {
                        onOpenAdmin();
                        return;
                      }
                      setActiveTab(tab.id);
                    }}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#054223] text-white'
                        : 'text-[#404942] hover:bg-[#f3f8f4] hover:text-[#054223]'
                    }`}
                  >
                    <span className={isActive ? 'text-[#f6c431]' : ''}>
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                    {tab.badge && tab.badge > 0 ? (
                      <span
                        className={`ml-auto px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                          isActive
                            ? 'bg-[#f6c431] text-[#101f16]'
                            : 'bg-[#e3f1e6] text-[#054223]'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={profile.isSignedIn ? onSignOut : onGoToLogin}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#ba1a1a] hover:bg-[#fff2f2] whitespace-nowrap shrink-0 lg:mt-2 lg:border-t lg:border-[#e3ece5] lg:pt-3"
              >
                <LogOut className="w-4 h-4" />
                <span>{profile.isSignedIn ? 'Logout' : 'Sign In'}</span>
              </button>
            </nav>
          </aside>

          {/* Main Workspace */}
          <div className="lg:col-span-9 rounded-2xl bg-white border border-[#dce6de] p-5 sm:p-8 shadow-xs min-w-0">
            {/* ============================================================= */}
            {/* 1. CUSTOMER DASHBOARD                                          */}
            {/* ============================================================= */}
            {activeTab === 'dashboard' ? (
              <div className="flex flex-col gap-6">
                <div className="rounded-2xl bg-[#054223] text-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display-serif text-xl sm:text-2xl font-extrabold">
                      Welcome, {profile.fullName || 'Valued Customer'}!
                    </h2>
                    <p className="text-xs text-white/80 mt-1">
                      Manage your orders, track parcels, download invoices, and request returns in one place.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="px-4 py-2 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Browse Store</span>
                  </button>
                </div>

                {/* KPI Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Orders', value: stats.total, color: 'text-[#054223]' },
                    { label: 'Pending / Active', value: stats.pending, color: 'text-[#a16207]' },
                    { label: 'Completed', value: stats.completed, color: 'text-[#149e49]' },
                    { label: 'Cancelled', value: stats.cancelled, color: 'text-[#ba1a1a]' },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-4 flex flex-col gap-1"
                    >
                      <span className="text-[11px] font-bold text-[#707971]">
                        {s.label}
                      </span>
                      <span className={`text-2xl font-extrabold tabular-nums ${s.color}`}>
                        {s.value}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Track Parcel', tab: 'track' as AccountTab, icon: Truck },
                    { label: 'Download Invoice', tab: 'invoices' as AccountTab, icon: FileText },
                    { label: 'Request Return', tab: 'returns' as AccountTab, icon: RotateCcw },
                    { label: 'Quick Reorder', tab: 'reorder' as AccountTab, icon: RefreshCw },
                  ].map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.label}
                        type="button"
                        onClick={() => setActiveTab(act.tab)}
                        className="p-3 rounded-xl border border-[#dce6de] bg-white hover:bg-[#edf8f1] text-xs font-extrabold text-[#054223] flex items-center gap-2 transition-colors"
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{act.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  {/* Recent Orders */}
                  <div className="md:col-span-7 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-[#101f16]">
                        Recent Orders
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="text-xs font-bold text-[#054223] hover:underline"
                      >
                        View All →
                      </button>
                    </div>
                    {orders.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#cbd5ce] bg-[#f8faf8] p-6 text-center text-xs text-[#707971]">
                        No orders yet. Start exploring our pure Unani herbal formulations!
                      </div>
                    ) : (
                      orders.slice(0, 4).map((o) => (
                        <div
                          key={o.orderId}
                          className="rounded-xl border border-[#dce6de] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#fbfdfb]"
                        >
                          <div>
                            <span className="font-extrabold text-[#054223]">
                              #{o.orderId}
                            </span>
                            <p className="text-[11px] text-[#55665c]">
                              {o.createdAt} · {o.items.length} item(s)
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold tabular-nums text-[#101f16]">
                              Rs. {o.total.toLocaleString()}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e3f4ec] text-[#054223]">
                              {normalizeDeliveryStatus(o.status)}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Account Information & Recent Activity */}
                  <div className="md:col-span-5 flex flex-col gap-4">
                    <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-4 flex flex-col gap-2 text-xs">
                      <div className="flex items-center justify-between">
                        <h3 className="font-extrabold text-[#101f16]">
                          Account Information
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('profile')}
                          className="text-[#054223] font-bold hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                      <p>
                        <strong>Name:</strong> {profile.fullName || 'Not set'}
                      </p>
                      <p>
                        <strong>Email:</strong> {profile.email || 'Not signed in'}
                      </p>
                      <p>
                        <strong>Phone:</strong> {profile.phone || 'Not set'}
                      </p>
                      <p>
                        <strong>City:</strong> {profile.city || 'Lahore'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#dce6de] bg-white p-4 flex flex-col gap-2 text-xs">
                      <h3 className="font-extrabold text-[#101f16] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#054223]" />
                        <span>Recent Order Activity</span>
                      </h3>
                      {orders.length === 0 ? (
                        <p className="text-[11px] text-[#707971]">
                          Order updates will appear here.
                        </p>
                      ) : (
                        orders.slice(0, 3).map((o) => (
                          <p key={o.orderId} className="text-[11px] text-[#404942]">
                            Order <strong>#{o.orderId}</strong> is currently{' '}
                            <strong className="text-[#054223]">
                              {normalizeDeliveryStatus(o.status)}
                            </strong>.
                          </p>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* ============================================================= */}
            {/* 2. ORDER HISTORY (Search, Filter, Thumbnails, Pagination)     */}
            {/* ============================================================= */}
            {activeTab === 'orders' ? (
              <div className="flex flex-col gap-5">
                <div className="border-b border-[#e3ece5] pb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                      My Orders ({filteredOrders.length})
                    </h2>
                    <p className="text-xs text-[#707971] mt-1">
                      Only orders placed with your account email are visible here.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#707971] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => {
                          setOrderSearch(e.target.value);
                          setOrderPage(1);
                        }}
                        placeholder="Search Order ID or product..."
                        className="pl-8 pr-3 py-1.5 rounded-lg border border-[#cbd5ce] text-xs w-48"
                      />
                    </div>
                    <select
                      value={orderStatusFilter}
                      onChange={(e) => {
                        setOrderStatusFilter(e.target.value);
                        setOrderPage(1);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#cbd5ce] bg-white text-xs font-bold"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Order Confirmed">Order Confirmed</option>
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Out for Delivery">Out for Delivery</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                {paginatedOrders.length === 0 ? (
                  <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-8 text-center flex flex-col items-center gap-3">
                    <ShoppingBag className="w-9 h-9 text-[#054223]" />
                    <p className="text-sm font-extrabold text-[#101f16]">
                      No matching orders found
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {paginatedOrders.map((ord) => (
                      <div
                        key={ord.orderId}
                        className="rounded-xl border border-[#dce6de] p-4 flex flex-col gap-3 bg-[#fbfdfb]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5ece7] pb-2.5">
                          <div>
                            <span className="text-sm font-extrabold text-[#054223] tabular-nums">
                              Order #{ord.orderId}
                            </span>
                            <span className="text-xs text-[#707971] block">
                              {ord.createdAt} · {ord.city} · Payment:{' '}
                              {ord.paymentStatus || 'pending'}
                            </span>
                          </div>
                          <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#e3f4ec] text-[#054223]">
                            {normalizeDeliveryStatus(ord.status)}
                          </span>
                        </div>

                        <div className="flex flex-col gap-2">
                          {ord.items.map((item) => {
                            const live = productById.get(item.id);
                            return (
                              <div
                                key={`${ord.orderId}-${item.id}`}
                                className="flex items-center gap-3 text-xs"
                              >
                                {item.image || live?.image ? (
                                  <ResilientImage
                                    src={item.image || live?.image || ''}
                                    alt={item.title}
                                    className="w-11 h-11 rounded-lg object-cover border border-[#dce6de] shrink-0"
                                    fallbackLabel={item.title}
                                  />
                                ) : null}
                                <div className="flex-1 min-w-0">
                                  <p className="font-bold text-[#101f16] truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-[#55665c]">
                                    Qty: {item.quantity} × Rs. {item.price.toLocaleString()}
                                  </p>
                                </div>
                                <span className="font-extrabold tabular-nums text-[#101f16]">
                                  Rs. {(item.price * item.quantity).toLocaleString()}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#e5ece7]">
                          <span className="text-sm font-extrabold text-[#054223] tabular-nums">
                            Total: Rs. {ord.total.toLocaleString()}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedOrderDetail(ord)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#cbe8dc] bg-white text-[#054223] text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Details</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveInvoice(getOrCreateInvoiceForOrder(ord))
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#cbe8dc] bg-white text-[#054223] text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Invoice</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (onTrackOrder) {
                                  onTrackOrder(ord.orderId);
                                } else {
                                  setTrackQuery(ord.orderId);
                                  setActiveTab('track');
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#e3f4ec] text-[#054223] text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Track</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleReorder(ord)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#054223] text-white text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>Reorder</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalOrderPages > 1 ? (
                  <div className="flex items-center justify-center gap-2 pt-2 text-xs">
                    <button
                      type="button"
                      disabled={orderPage <= 1}
                      onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1 rounded-lg border border-[#cbd5ce] disabled:opacity-40 font-bold"
                    >
                      Previous
                    </button>
                    <span className="font-bold text-[#404942]">
                      Page {orderPage} of {totalOrderPages}
                    </span>
                    <button
                      type="button"
                      disabled={orderPage >= totalOrderPages}
                      onClick={() =>
                        setOrderPage((p) => Math.min(totalOrderPages, p + 1))
                      }
                      className="px-3 py-1 rounded-lg border border-[#cbd5ce] disabled:opacity-40 font-bold"
                    >
                      Next
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* ============================================================= */}
            {/* 3. TRACK ORDERS (Connected to Shipping & Delivery System)     */}
            {/* ============================================================= */}
            {activeTab === 'track' ? (
              <div className="flex flex-col gap-5">
                <div className="border-b border-[#e3ece5] pb-4">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                    Track My Orders
                  </h2>
                  <p className="text-xs text-[#707971] mt-1">
                    Enter your Order ID or Tracking Number to follow live courier updates.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={trackQuery}
                    onChange={(e) => setTrackQuery(e.target.value)}
                    placeholder="Order ID (e.g. KM-5952) or Tracking #"
                    className="flex-1 min-w-[200px] px-3.5 py-2 rounded-lg border border-[#cbd5ce] text-xs font-semibold"
                  />
                  {onTrackOrder && trackedMatch ? (
                    <button
                      type="button"
                      onClick={() => onTrackOrder(trackedMatch.orderId)}
                      className="px-4 py-2 rounded-lg bg-[#054223] text-white text-xs font-bold"
                    >
                      Open Full Tracking Page
                    </button>
                  ) : null}
                </div>

                {trackedMatch ? (
                  <div className="rounded-xl border border-[#b8dfc5] bg-[#f1faf4] p-4 sm:p-5 flex flex-col gap-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-base font-extrabold text-[#054223]">
                        Order #{trackedMatch.orderId}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-[#054223] text-white font-extrabold text-[11px]">
                        {trackedShipment?.deliveryStatus ||
                          normalizeDeliveryStatus(trackedMatch.status)}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-3 rounded-lg border border-[#d1ead9]">
                      <p>
                        <strong>Tracking #:</strong>{' '}
                        <span className="font-mono text-[#054223]">
                          {trackedShipment?.trackingNumber ||
                            trackedMatch.trackingNumber ||
                            'Pending'}
                        </span>
                      </p>
                      <p>
                        <strong>Courier:</strong>{' '}
                        {trackedShipment?.courierName ||
                          trackedMatch.courierName ||
                          'Karar Express'}
                      </p>
                      <p>
                        <strong>Est. Delivery:</strong>{' '}
                        {trackedShipment?.estimatedDeliveryDate ||
                          trackedMatch.estimatedDeliveryDate ||
                          '2–4 business days'}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {(
                        [
                          'Order Confirmed',
                          'Processing',
                          'Shipped',
                          'Out for Delivery',
                          'Delivered',
                        ] as const
                      ).map((step, i) => {
                        const curStatus =
                          trackedShipment?.deliveryStatus ||
                          normalizeDeliveryStatus(trackedMatch.status);
                        const orderIdx = [
                          'Order Confirmed',
                          'Processing',
                          'Shipped',
                          'Out for Delivery',
                          'Delivered',
                        ].indexOf(curStatus);
                        const done = i <= Math.max(0, orderIdx);
                        return (
                          <div
                            key={step}
                            className={`p-2 rounded-lg border text-center font-bold text-[10px] ${
                              done
                                ? 'bg-[#054223] text-white border-[#054223]'
                                : 'bg-white text-[#707971] border-[#dce6de]'
                            }`}
                          >
                            {step}
                          </div>
                        );
                      })}
                    </div>
                    {(trackedShipment?.events ?? []).length > 0 ? (
                      <div className="bg-white rounded-lg border border-[#dce6de] p-3 flex flex-col gap-1">
                        <strong className="text-[#101f16]">Tracking History:</strong>
                        {trackedShipment?.events.map((ev) => (
                          <p key={ev.id} className="text-[11px] text-[#404942]">
                            <strong>{ev.status}</strong> ({ev.location}) — {ev.description}
                          </p>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-xs text-[#707971]">
                    Select or enter one of your Order IDs above.
                  </p>
                )}
              </div>
            ) : null}

            {/* ============================================================= */}
            {/* 4. MY INVOICES                                                 */}
            {/* ============================================================= */}
            {activeTab === 'invoices' ? (
              <div className="flex flex-col gap-5">
                <div className="border-b border-[#e3ece5] pb-4">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                    My Invoices ({invoices.length})
                  </h2>
                  <p className="text-xs text-[#707971] mt-1">
                    View, print, or download PDF-ready invoices for your orders.
                  </p>
                </div>

                {invoices.length === 0 ? (
                  <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-8 text-center text-xs text-[#707971]">
                    Invoices are automatically created once you place an order.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#dce6de]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#f4faf6] text-[#404942] border-b border-[#dce6de]">
                        <tr>
                          <th className="py-2.5 px-3 font-extrabold">Invoice #</th>
                          <th className="py-2.5 px-3 font-extrabold">Order ID</th>
                          <th className="py-2.5 px-3 font-extrabold">Date</th>
                          <th className="py-2.5 px-3 font-extrabold">Total</th>
                          <th className="py-2.5 px-3 font-extrabold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#edf4f0]">
                        {invoices.map((inv) => (
                          <tr key={inv.invoiceNumber}>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#054223]">
                              {inv.invoiceNumber}
                            </td>
                            <td className="py-2.5 px-3 font-bold">#{inv.orderId}</td>
                            <td className="py-2.5 px-3 text-[#55665c]">{inv.invoiceDate}</td>
                            <td className="py-2.5 px-3 font-extrabold tabular-nums">
                              Rs. {inv.grandTotal.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setActiveInvoice(inv)}
                                  className="px-2.5 py-1 rounded-lg bg-[#e3f4ec] text-[#054223] font-bold"
                                >
                                  View / Print
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadInvoiceDocument(inv)}
                                  className="px-2.5 py-1 rounded-lg bg-[#054223] text-white font-bold"
                                >
                                  Download
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}

            {/* ============================================================= */}
            {/* 5. MANAGE ADDRESSES (Add, Edit, Delete, Shipping & Billing)   */}
            {/* ============================================================= */}
            {activeTab === 'addresses' ? (
              <div className="flex flex-col gap-5">
                <div className="border-b border-[#e3ece5] pb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                      Manage Addresses
                    </h2>
                    <p className="text-xs text-[#707971] mt-1">
                      Save multiple shipping and billing addresses for faster checkout.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (showAddrForm) resetAddrForm();
                      else setShowAddrForm(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs font-extrabold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showAddrForm ? 'Cancel' : 'Add New Address'}</span>
                  </button>
                </div>

                {showAddrForm ? (
                  <form
                    onSubmit={handleSaveAddress}
                    noValidate
                    className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-5 flex flex-col gap-3"
                  >
                    <h3 className="text-sm font-extrabold text-[#054223]">
                      {editingAddrId ? 'Edit Address' : 'New Saved Address'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={addrLabel}
                        onChange={(e) =>
                          setAddrLabel(e.target.value as CustomerAddress['label'])
                        }
                        className="px-3 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-xs font-bold"
                      >
                        <option value="Home">Home</option>
                        <option value="Clinic / Office">Clinic / Office</option>
                        <option value="Family">Family</option>
                      </select>
                      <FormInput
                        id="addr-recipient"
                        label="Full Name"
                        required
                        value={addrName}
                        onChange={setAddrName}
                        placeholder="Recipient full name"
                        error={addrTouched && !addrName.trim() ? 'Required' : null}
                      />
                      <FormInput
                        id="addr-phone"
                        label="Phone Number"
                        required
                        value={addrPhone}
                        onChange={setAddrPhone}
                        placeholder="0300-1234567"
                        error={addrTouched ? validatePhone(addrPhone) : null}
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <select
                        value={addrCountry}
                        onChange={(e) => setAddrCountry(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs font-semibold"
                      >
                        {Object.keys(COUNTRIES_AND_PROVINCES).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        value={addrProvince}
                        onChange={(e) => setAddrProvince(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs font-semibold"
                      >
                        {(COUNTRIES_AND_PROVINCES[addrCountry] || ['Punjab']).map(
                          (p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          )
                        )}
                      </select>
                      <select
                        value={addrCity}
                        onChange={(e) => setAddrCity(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs font-semibold"
                      >
                        {(PROVINCE_CITY_MAP[addrProvince] || ['Lahore']).map(
                          (ct) => (
                            <option key={ct} value={ct}>
                              {ct}
                            </option>
                          )
                        )}
                      </select>
                      <input
                        type="text"
                        value={addrPostalCode}
                        onChange={(e) => setAddrPostalCode(e.target.value)}
                        placeholder="Postal Code"
                        className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                      />
                    </div>
                    <FormInput
                      id="addr-street"
                      label="Complete Street Address"
                      required
                      value={addrStreet}
                      onChange={setAddrStreet}
                      placeholder="House #, Street, Sector / Landmark"
                      error={addrTouched && !addrStreet.trim() ? 'Required' : null}
                    />
                    <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#404942]">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={addrDefaultShipping}
                          onChange={(e) => setAddrDefaultShipping(e.target.checked)}
                        />
                        <span>Default Shipping Address</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={addrDefaultBilling}
                          onChange={(e) => setAddrDefaultBilling(e.target.checked)}
                        />
                        <span>Default Billing Address</span>
                      </label>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-lg bg-[#054223] text-white text-xs font-extrabold"
                      >
                        {editingAddrId ? 'Update Address' : 'Save Address'}
                      </button>
                    </div>
                  </form>
                ) : null}

                {addresses.length === 0 ? (
                  <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-8 text-center text-xs text-[#707971]">
                    No saved addresses yet. Click &ldquo;Add New Address&rdquo; above.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                          addr.isDefault || addr.isDefaultShipping
                            ? 'border-[#054223] bg-[#f3f8f4]'
                            : 'border-[#dce6de] bg-white'
                        }`}
                      >
                        <div className="text-xs flex flex-col gap-1">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-extrabold uppercase text-[#054223]">
                              {addr.label}
                            </span>
                            <div className="flex gap-1">
                              {addr.isDefault || addr.isDefaultShipping ? (
                                <span className="text-[9px] font-extrabold bg-[#054223] text-white px-2 py-0.5 rounded">
                                  Default Shipping
                                </span>
                              ) : null}
                              {addr.isDefaultBilling ? (
                                <span className="text-[9px] font-extrabold bg-[#f6c431] text-[#101f16] px-2 py-0.5 rounded">
                                  Default Billing
                                </span>
                              ) : null}
                            </div>
                          </div>
                          <p className="text-sm font-extrabold text-[#101f16] mt-1">
                            {addr.recipientName}
                          </p>
                          <p className="text-[#404942]">
                            {addr.streetAddress}, {addr.city}
                            {addr.province ? `, ${addr.province}` : ''}
                            {addr.postalCode ? ` (${addr.postalCode})` : ''}
                          </p>
                          <p className="text-[#55665c]">
                            {addr.country || 'Pakistan'} · {addr.phone}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#dce6de] text-[11px]">
                          <div className="flex flex-wrap gap-2">
                            {!addr.isDefault && !addr.isDefaultShipping ? (
                              <button
                                type="button"
                                onClick={() => onSetDefaultAddress(addr.id)}
                                className="font-bold text-[#054223] hover:underline"
                              >
                                Set Shipping
                              </button>
                            ) : null}
                            {!addr.isDefaultBilling && onSetDefaultBillingAddress ? (
                              <button
                                type="button"
                                onClick={() => onSetDefaultBillingAddress(addr.id)}
                                className="font-bold text-[#a16207] hover:underline"
                              >
                                Set Billing
                              </button>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAddrId(addr.id);
                                setAddrLabel(addr.label);
                                setAddrName(addr.recipientName);
                                setAddrPhone(addr.phone);
                                setAddrCountry(addr.country || 'Pakistan');
                                setAddrProvince(addr.province || 'Punjab');
                                setAddrCity(addr.city);
                                setAddrPostalCode(addr.postalCode || '');
                                setAddrStreet(addr.streetAddress);
                                setAddrDefaultShipping(
                                  addr.isDefault || Boolean(addr.isDefaultShipping)
                                );
                                setAddrDefaultBilling(Boolean(addr.isDefaultBilling));
                                setShowAddrForm(true);
                              }}
                              className="p-1.5 rounded-lg bg-[#e3f4ec] text-[#054223]"
                              title="Edit Address"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAddr(addr)}
                              className="p-1.5 rounded-lg bg-[#fff2f2] text-[#ba1a1a]"
                              title="Delete Address"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* ============================================================= */}
            {/* 6. MY PROFILE (Avatar, Name, Verified Email, DOB, Gender)     */}
            {/* ============================================================= */}
            {activeTab === 'profile' ? (
              <div className="flex flex-col gap-5">
                <div className="border-b border-[#e3ece5] pb-4">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                    My Profile
                  </h2>
                  <p className="text-xs text-[#707971] mt-1">
                    Update your personal details. Changing your email sends a verification link for security.
                  </p>
                </div>

                {profileSavedMsg ? (
                  <div className="rounded-lg bg-[#f3f8f4] border border-[#96d5a9] px-4 py-3 text-xs font-bold text-[#054223] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{profileSavedMsg}</span>
                  </div>
                ) : null}
                {profileErrorMsg ? (
                  <div className="rounded-lg bg-[#fff2f2] border border-[#f5c2c2] px-4 py-3 text-xs font-bold text-[#ba1a1a]">
                    {profileErrorMsg}
                  </div>
                ) : null}

                <form onSubmit={handleSaveProfile} noValidate className="flex flex-col gap-4">
                  <div className="flex items-center gap-4">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Profile"
                        className="w-16 h-16 rounded-full object-cover border-2 border-[#054223]"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-[#e3f1e6] text-[#054223] font-extrabold text-xl flex items-center justify-center">
                        {(fullName || email || 'K').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#cbe8dc] bg-[#f4faf6] text-[#054223] text-xs font-bold cursor-pointer hover:bg-[#e3f1e6]">
                      <Camera className="w-4 h-4" />
                      <span>Upload Profile Picture</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      id="profile-name"
                      label="Full Name"
                      required
                      value={fullName}
                      onChange={setFullName}
                      placeholder="Your full name"
                      error={profileTouched ? profileNameError : null}
                    />
                    <FormInput
                      id="profile-email"
                      label="Email Address (verified on change)"
                      type="email"
                      required
                      value={email}
                      onChange={setEmail}
                      placeholder="name@example.com"
                      error={profileTouched ? profileEmailError : null}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormInput
                      id="profile-phone"
                      label="Phone Number"
                      type="tel"
                      value={phone}
                      onChange={setPhone}
                      placeholder="0300-1234567"
                      error={profileTouched ? profilePhoneError : null}
                    />
                    <label className="flex flex-col gap-1.5 text-xs font-bold text-[#101f16]">
                      Date of Birth (optional)
                      <input
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        className="px-3.5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-bold text-[#101f16]">
                      Gender (optional)
                      <select
                        value={gender}
                        onChange={(e) =>
                          setGender(e.target.value as CustomerProfile['gender'])
                        }
                        className="px-3.5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-xs"
                      >
                        <option value="">Prefer not to specify</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-fit px-6 py-2.5 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-xs font-extrabold"
                  >
                    Update Profile
                  </button>
                </form>
              </div>
            ) : null}

            {/* ============================================================= */}
            {/* 7. CHANGE PASSWORD (Current Required + Strength Indicator)    */}
            {/* ============================================================= */}
            {activeTab === 'password' ? (
              <div className="flex flex-col gap-5 max-w-lg">
                <div className="border-b border-[#e3ece5] pb-4">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                    {recoveryMode ? 'Reset Your Password' : 'Change Password'}
                  </h2>
                  <p className="text-xs text-[#707971] mt-1">
                    {recoveryMode
                      ? 'Password recovery link verified. Enter your new password below.'
                      : 'Requires your current password for verification. Passwords are hashed securely via Supabase Auth.'}
                  </p>
                </div>

                {pwdErrorMsg ? (
                  <div className="rounded-lg bg-[#fff2f2] border border-[#f5c2c2] px-4 py-3 text-xs font-bold text-[#ba1a1a]">
                    {pwdErrorMsg}
                  </div>
                ) : null}
                {pwdSavedMsg ? (
                  <div className="rounded-lg bg-[#f3f8f4] border border-[#96d5a9] px-4 py-3 text-xs font-bold text-[#054223] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{pwdSavedMsg}</span>
                  </div>
                ) : null}

                <form onSubmit={handleUpdatePassword} noValidate className="flex flex-col gap-4">
                  {!recoveryMode ? (
                    <FormInput
                      id="acct-curr-pwd"
                      label="Current Password"
                      type="password"
                      required
                      value={currentPassword}
                      onChange={setCurrentPassword}
                      onBlur={() => setPwdTouched((t) => ({ ...t, current: true }))}
                      placeholder="Enter your current password"
                      error={pwdTouched.current ? currPwdError : null}
                    />
                  ) : null}
                  <div>
                    <FormInput
                      id="acct-new-pwd"
                      label="New Password"
                      type="password"
                      required
                      value={newPassword}
                      onChange={setNewPassword}
                      onBlur={() => setPwdTouched((t) => ({ ...t, next: true }))}
                      placeholder="Minimum 8 chars, mixed case + number"
                      error={pwdTouched.next ? pwdEval.error : null}
                    />
                    {newPassword.length > 0 ? (
                      <div className="mt-2 flex flex-col gap-1">
                        <div className="flex gap-1 h-1.5">
                          {[0, 1, 2, 3].map((i) => (
                            <div
                              key={i}
                              className={`flex-1 rounded-full ${
                                i < pwdEval.score + 1
                                  ? pwdEval.score >= 3
                                    ? 'bg-[#054223]'
                                    : pwdEval.score >= 2
                                    ? 'bg-[#f6c431]'
                                    : 'bg-[#ba1a1a]'
                                  : 'bg-[#e5e7eb]'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-bold text-[#55665c]">
                          Strength: {pwdEval.label}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <FormInput
                    id="acct-confirm-pwd"
                    label="Confirm New Password"
                    type="password"
                    required
                    value={confirmNewPassword}
                    onChange={setConfirmNewPassword}
                    onBlur={() => setPwdTouched((t) => ({ ...t, confirm: true }))}
                    placeholder="Re-enter new password"
                    error={pwdTouched.confirm ? confirmPwdError : null}
                  />
                  <button
                    type="submit"
                    disabled={isUpdatingPwd}
                    className="w-fit px-6 py-2.5 rounded-lg bg-[#054223] hover:bg-[#032e18] disabled:opacity-60 text-white text-xs font-extrabold"
                  >
                    {isUpdatingPwd ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              </div>
            ) : null}

            {/* ============================================================= */}
            {/* 8. RETURNS & REFUNDS                                           */}
            {/* ============================================================= */}
            {activeTab === 'returns' ? (
              <AccountReturnsTab
                orders={orders}
                customerEmail={profile.email}
              />
            ) : null}

            {/* ============================================================= */}
            {/* 9. REORDER PRODUCTS (Always Uses Live Catalog Price & Stock)   */}
            {/* ============================================================= */}
            {activeTab === 'reorder' ? (
              <div className="flex flex-col gap-5">
                <div className="border-b border-[#e3ece5] pb-4">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                    Reorder Previous Products
                  </h2>
                  <p className="text-xs text-[#707971] mt-1">
                    Live catalog stock and current prices are automatically checked before adding items to your cart.
                  </p>
                </div>

                {orders.length === 0 ? (
                  <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-8 text-center text-xs text-[#707971]">
                    Place your first order to unlock quick reordering.
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {orders.map((ord) => {
                      const plan = computeReorderPlan(ord.items, products);
                      return (
                        <div
                          key={ord.orderId}
                          className="rounded-xl border border-[#dce6de] bg-[#fbfdfb] p-4 flex flex-col gap-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-extrabold text-[#054223]">
                              Order #{ord.orderId} · {ord.createdAt}
                            </span>
                            <button
                              type="button"
                              disabled={plan.addedItems.length === 0}
                              onClick={() => void handleReorder(ord)}
                              className="px-3.5 py-1.5 rounded-lg bg-[#054223] disabled:opacity-40 text-white font-extrabold inline-flex items-center gap-1.5"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>
                                Reorder Available ({plan.addedItems.length})
                              </span>
                            </button>
                          </div>
                          {plan.addedItems.map((entry) => (
                            <div
                              key={entry.item.id}
                              className="flex items-center justify-between gap-2 bg-white border border-[#e5ece7] rounded-lg p-2.5"
                            >
                              <div>
                                <p className="font-bold text-[#101f16]">
                                  {entry.item.title} × {entry.quantityAdded}
                                </p>
                                {entry.oldPrice !== entry.currentPrice ? (
                                  <p className="text-[10px] text-[#a16207] font-bold">
                                    Price updated: Rs. {entry.oldPrice} → Rs. {entry.currentPrice}
                                  </p>
                                ) : null}
                              </div>
                              <span className="font-extrabold text-[#054223] tabular-nums">
                                Rs. {entry.currentPrice.toLocaleString()}
                              </span>
                            </div>
                          ))}
                          {plan.skippedItems.map((sk) => (
                            <div
                              key={sk.title}
                              className="text-[11px] text-[#ba1a1a] bg-[#fff5f5] border border-[#f5c2c2] rounded-lg px-2.5 py-1.5"
                            >
                              <strong>{sk.title}:</strong> {sk.reason}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}

            {/* 10. ADMIN PANEL */}
            {activeTab === 'admin' ? (
              <AdminProductGalleryManager
                profile={profile}
                products={products}
                bundles={bundles}
                orders={allOrdersForAdmin ?? orders}
                onGoToLogin={onGoToLogin}
                onAdminClaimed={onAdminClaimed}
                onSaveProductGallery={onSaveProductGallery}
                onUpdateProduct={onUpdateProduct}
                onAddNewProduct={onAddNewProduct}
                onDeleteProduct={onDeleteProduct}
                onUpdateBundles={onUpdateBundles}
                onUpdateOrderStatus={onUpdateOrderStatus}
                onRefreshSale={onRefreshSale}
                onBackToWebsite={onBackHome}
              />
            ) : null}
          </div>
        </div>
      </div>

      {/* Invoice Modal */}
      <InvoiceModal
        invoice={activeInvoice}
        onClose={() => setActiveInvoice(null)}
      />

      {/* Order Details Modal */}
      {selectedOrderDetail ? (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#dce6de] max-w-lg w-full p-5 shadow-2xl flex flex-col gap-3 text-xs">
            <div className="flex items-center justify-between border-b border-[#e5ece7] pb-2">
              <h3 className="text-base font-extrabold text-[#054223]">
                Order #{selectedOrderDetail.orderId} Details
              </h3>
              <button
                type="button"
                onClick={() => setSelectedOrderDetail(null)}
                className="p-1 rounded-lg hover:bg-[#f0f4f1]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p>
              <strong>Recipient:</strong> {selectedOrderDetail.customerName} ({selectedOrderDetail.phone})
            </p>
            <p>
              <strong>Delivery Address:</strong> {selectedOrderDetail.address},{' '}
              {selectedOrderDetail.city}
            </p>
            <p>
              <strong>Payment:</strong> {selectedOrderDetail.paymentMethod}
            </p>
            <div className="bg-[#f8faf8] border border-[#dce6de] rounded-xl p-3 flex flex-col gap-1">
              {selectedOrderDetail.items.map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>
                    {it.title} × {it.quantity}
                  </span>
                  <strong>Rs. {(it.price * it.quantity).toLocaleString()}</strong>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center pt-1">
              <span className="text-sm font-extrabold text-[#054223]">
                Total: Rs. {selectedOrderDetail.total.toLocaleString()}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void handleReorder(selectedOrderDetail);
                    setSelectedOrderDetail(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#054223] text-white font-bold"
                >
                  Reorder
                </button>
                <button
                  type="button"
                  onClick={() => onOpenOrderConfirmation(selectedOrderDetail.orderId)}
                  className="px-3 py-1.5 rounded-lg bg-[#e3f4ec] text-[#054223] font-bold"
                >
                  Receipt
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Confirm Delete Address Dialog */}
      {confirmDeleteAddr ? (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#dce6de] max-w-sm w-full p-5 shadow-xl flex flex-col gap-3">
            <h4 className="text-sm font-extrabold text-[#101f16]">
              Delete &ldquo;{confirmDeleteAddr.label}&rdquo; address?
            </h4>
            <p className="text-xs text-[#55665c]">
              {confirmDeleteAddr.streetAddress}, {confirmDeleteAddr.city}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteAddr(null)}
                className="px-4 py-1.5 rounded-lg border border-[#cbd5ce] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAddress(confirmDeleteAddr.id);
                  setConfirmDeleteAddr(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-[#ba1a1a] text-white text-xs font-extrabold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
