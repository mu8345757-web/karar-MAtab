import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Images,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  User,
} from 'lucide-react';
import { AdminProductGalleryManager } from '../components/AdminProductGalleryManager';
import { FormInput } from '../components/FormInput';
import { PageBanner } from '../components/PageBanner';
import { ALL_PRODUCTS } from '../data/catalog';
import {
  PAKISTAN_CITIES,
  updatePasswordWithSupabase,
  validateEmail,
  validatePasswordStrength,
  validatePhone,
} from '../services/api';
import {
  AccountTab,
  CustomerAddress,
  CustomerProfile,
  OrderReceipt,
  Product,
  ProductImageRecord,
} from '../types';

interface AccountPageProps {
  initialTab?: AccountTab;
  profile: CustomerProfile;
  addresses: CustomerAddress[];
  orders: OrderReceipt[];
  products?: Product[];
  onUpdateProfile: (next: CustomerProfile) => void;
  onAddAddress: (addr: Omit<CustomerAddress, 'id'>) => void;
  onDeleteAddress: (id: string) => void;
  onSetDefaultAddress: (id: string) => void;
  onOpenOrderConfirmation: (orderId: string) => void;
  onAdminClaimed?: () => Promise<void> | void;
  onSaveProductGallery?: (
    productId: string,
    images: ProductImageRecord[]
  ) => void;
  onUpdateProduct?: (product: Product) => void;
  onAddNewProduct?: (product: Product) => void;
  onDeleteProduct?: (productId: string) => void;
  onUpdateOrderStatus?: (orderId: string, status: OrderReceipt['status']) => void;
  onRefreshSale?: () => Promise<void> | void;
  onOpenAdmin?: () => void;
  onSignOut: () => void;
  onGoToLogin: () => void;
  onBackHome: () => void;
}

const TABS: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
  { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
  { id: 'orders', label: 'Orders', icon: <Package className="w-4 h-4" /> },
  { id: 'addresses', label: 'Addresses', icon: <MapPin className="w-4 h-4" /> },
  {
    id: 'password',
    label: 'Password Settings',
    icon: <KeyRound className="w-4 h-4" />,
  },
  {
    id: 'admin',
    label: 'Admin Panel',
    icon: <Images className="w-4 h-4" />,
  },
];

export const AccountPage: React.FC<AccountPageProps> = ({
  initialTab = 'profile',
  profile,
  addresses,
  orders,
  products = ALL_PRODUCTS,
  onUpdateProfile,
  onAddAddress,
  onDeleteAddress,
  onSetDefaultAddress,
  onOpenOrderConfirmation,
  onAdminClaimed = () => {},
  onSaveProductGallery = () => {},
  onUpdateProduct,
  onAddNewProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onRefreshSale,
  onOpenAdmin,
  onSignOut,
  onGoToLogin,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);

  // Profile form state
  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [city, setCity] = useState(profile.city);
  const [preferredMizaj, setPreferredMizaj] = useState(profile.preferredMizaj);
  const [profileTouched, setProfileTouched] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  // New Address form state
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState<CustomerAddress['label']>('Home');
  const [addrName, setAddrName] = useState(profile.fullName);
  const [addrPhone, setAddrPhone] = useState(profile.phone);
  const [addrCity, setAddrCity] = useState(profile.city || 'Lahore');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrDefault, setAddrDefault] = useState(addresses.length === 0);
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
  }, [profile]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const profileNameError = !fullName.trim() ? 'Full name is required.' : null;
  const profileEmailError = validateEmail(email);
  const profilePhoneError = phone.trim() ? validatePhone(phone) : null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileTouched(true);
    setProfileSavedMsg(null);
    if (profileNameError || profileEmailError || profilePhoneError) return;

    const updated: CustomerProfile = {
      ...profile,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city,
      preferredMizaj,
    };
    onUpdateProfile(updated);
    setProfileSavedMsg('Profile preferences updated.');
  };

  const addrNameError = !addrName.trim() ? 'Recipient name is required.' : null;
  const addrPhoneError = validatePhone(addrPhone);
  const addrStreetError = !addrStreet.trim()
    ? 'Street address & landmark are required.'
    : null;

  const handleCreateAddress = (e: React.FormEvent) => {
    e.preventDefault();
    setAddrTouched(true);
    if (addrNameError || addrPhoneError || addrStreetError) return;

    onAddAddress({
      label: addrLabel,
      recipientName: addrName.trim(),
      phone: addrPhone.trim(),
      city: addrCity,
      streetAddress: addrStreet.trim(),
      isDefault: addrDefault,
    });
    setAddrStreet('');
    setAddrTouched(false);
    setShowAddrForm(false);
  };

  const currPwdError = !currentPassword
    ? 'Current password is required.'
    : currentPassword.length < 6
      ? 'Enter at least 6 characters.'
      : null;
  const newPwdStrength = validatePasswordStrength(newPassword);
  const confirmPwdError = !confirmNewPassword
    ? 'Please confirm your new password.'
    : confirmNewPassword !== newPassword
      ? 'New passwords do not match.'
      : null;

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdTouched({ current: true, next: true, confirm: true });
    setPwdSavedMsg(null);
    setPwdErrorMsg(null);
    if (currPwdError || newPwdStrength.error || confirmPwdError) return;

    setIsUpdatingPwd(true);
    try {
      const res = await updatePasswordWithSupabase(
        profile.email,
        currentPassword,
        newPassword
      );
      if (res.error) {
        setPwdErrorMsg(res.error);
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwdTouched({});
      setPwdSavedMsg('Your account password has been updated.');
    } finally {
      setIsUpdatingPwd(false);
    }
  };

  return (
    <div className="w-full bg-[#f8faf8] flex-1">
      <PageBanner
        title="My Karar Matab Account"
        subtitle={
          profile.isSignedIn
            ? `Welcome back, ${profile.fullName || profile.email}`
            : 'Manage your herbal orders, delivery addresses, profile & security settings'
        }
        breadcrumbs={[{ label: 'My Account' }]}
        onBackHome={onBackHome}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        {!profile.isSignedIn ? (
          <div className="mb-6 rounded-xl border border-[#e5dcb8] bg-[#f3edd6] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#101f16] font-semibold">
              Sign in or create an account to sync your orders and delivery addresses across devices.
            </p>
            <button
              type="button"
              onClick={onGoToLogin}
              className="px-4 py-2 rounded-md bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold whitespace-nowrap"
            >
              Go to Sign In
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar / Mobile Tabs */}
          <aside className="lg:col-span-3 rounded-2xl bg-white border border-[#dce6de] p-3 flex flex-col gap-2">
            <div className="hidden lg:flex items-center gap-3 p-3 border-b border-[#e3ece5] mb-1">
              <div className="w-10 h-10 rounded-full bg-[#e3f1e6] text-[#0b4a26] flex items-center justify-center font-extrabold text-sm shrink-0">
                {(profile.fullName || profile.email || 'K')
                  .charAt(0)
                  .toUpperCase()}
              </div>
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
              aria-label="Account sections"
              className="flex lg:flex-col overflow-x-auto no-scrollbar gap-1.5"
            >
              {TABS.map((tab) => {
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
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#0b4a26] text-white'
                        : 'text-[#404942] hover:bg-[#f3f8f4] hover:text-[#0b4a26]'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.id === 'orders' && orders.length > 0 ? (
                      <span
                        className={`ml-auto px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                          isActive
                            ? 'bg-[#f6c431] text-[#101f16]'
                            : 'bg-[#e3f1e6] text-[#0b4a26]'
                        }`}
                      >
                        {orders.length}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              {profile.isSignedIn ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-bold text-[#ba1a1a] hover:bg-[#fff2f2] whitespace-nowrap shrink-0 lg:mt-2 lg:border-t lg:border-[#e3ece5] lg:pt-3"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              ) : null}
            </nav>
          </aside>

          {/* Main Tab Content */}
          <div className="lg:col-span-9 rounded-2xl bg-white border border-[#dce6de] p-5 sm:p-8 shadow-xs">
            {/* 1. PROFILE TAB */}
            {activeTab === 'profile' ? (
              <div className="flex flex-col gap-5">
                <div className="border-b border-[#e3ece5] pb-4">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                    Personal Profile &amp; Mizaj Preferences
                  </h2>
                  <p className="text-xs text-[#707971] mt-1">
                    Keep your contact details and Unani temperament preferences updated for faster consultations and COD orders.
                  </p>
                </div>

                {profileSavedMsg ? (
                  <div className="rounded-lg bg-[#f3f8f4] border border-[#96d5a9] px-4 py-3 text-xs font-bold text-[#0b4a26] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{profileSavedMsg}</span>
                  </div>
                ) : null}

                <form onSubmit={handleSaveProfile} noValidate className="flex flex-col gap-4">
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
                      label="Email Address"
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
                      label="Mobile Phone"
                      type="tel"
                      value={phone}
                      onChange={setPhone}
                      placeholder="0300-1234567"
                      error={profileTouched ? profilePhoneError : null}
                    />

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="profile-city"
                        className="text-xs font-bold text-[#101f16]"
                      >
                        City
                      </label>
                      <select
                        id="profile-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-sm text-[#101f16] focus:outline-none focus:border-[#0b4a26]"
                      >
                        {PAKISTAN_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="profile-mizaj"
                        className="text-xs font-bold text-[#101f16]"
                      >
                        Preferred Unani Mizaj
                      </label>
                      <select
                        id="profile-mizaj"
                        value={preferredMizaj}
                        onChange={(e) => setPreferredMizaj(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-sm text-[#101f16] focus:outline-none focus:border-[#0b4a26]"
                      >
                        <option value="Balanced (Motadil)">Balanced (Motadil)</option>
                        <option value="Warm & Dry (Safrawi)">Warm &amp; Dry (Safrawi)</option>
                        <option value="Cool & Moist (Balghami)">Cool &amp; Moist (Balghami)</option>
                        <option value="Unsure — Need Tabib Nabz Check">Unsure — Need Tabib Nabz Check</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs sm:text-sm font-bold transition-colors"
                    >
                      Save Profile Details
                    </button>
                  </div>
                </form>
              </div>
            ) : null}

            {/* 2. ORDERS TAB */}
            {activeTab === 'orders' ? (
              <div className="flex flex-col gap-5">
                <div className="border-b border-[#e3ece5] pb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                      Your Orders
                    </h2>
                    <p className="text-xs text-[#707971] mt-1">
                      Review itemized receipts and delivery statuses for your Karar Matab orders.
                    </p>
                  </div>
                </div>

                {orders.length === 0 ? (
                  <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-8 text-center flex flex-col items-center gap-3">
                    <ShoppingBag className="w-9 h-9 text-[#0b4a26]" />
                    <h3 className="text-base font-extrabold text-[#101f16]">
                      No orders placed yet
                    </h3>
                    <p className="text-xs sm:text-sm text-[#404942] max-w-md">
                      Once you review an order through Checkout, its itemized summary and Order ID will appear right here.
                    </p>
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="px-5 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold"
                    >
                      Explore Herbal Remedies
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {orders.map((ord) => (
                      <div
                        key={ord.orderId}
                        className="rounded-xl border border-[#dce6de] p-4 sm:p-5 flex flex-col gap-3 bg-[#f8faf8]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3ece5] pb-3">
                          <div>
                            <span className="text-sm font-extrabold text-[#0b4a26] tabular-nums">
                              Order #{ord.orderId}
                            </span>
                            <span className="text-xs text-[#707971] block">
                              {ord.createdAt} · {ord.city}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold px-2.5 py-1 rounded bg-[#f3edd6] text-[#7b5800]">
                              {ord.status ?? 'Pending Backend Dispatch Sync'}
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenOrderConfirmation(ord.orderId)}
                              className="px-3 py-1.5 rounded-md bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold"
                            >
                              View Confirmation
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1 text-xs text-[#404942]">
                          {ord.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex justify-between tabular-nums"
                            >
                              <span>
                                {item.title} × {item.quantity}
                              </span>
                              <span className="font-bold text-[#101f16]">
                                Rs. {(item.price * item.quantity).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e3ece5] text-xs">
                          <span className="text-[#404942]">
                            Payment: <strong>{ord.paymentMethod}</strong>
                          </span>
                          <span className="text-sm font-extrabold text-[#0b4a26] tabular-nums">
                            Total: Rs. {ord.total.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* 3. ADDRESSES TAB */}
            {activeTab === 'addresses' ? (
              <div className="flex flex-col gap-5">
                <div className="border-b border-[#e3ece5] pb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                      Saved Delivery Addresses
                    </h2>
                    <p className="text-xs text-[#707971] mt-1">
                      Save home or clinic delivery details to pre-fill Checkout automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs font-extrabold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showAddrForm ? 'Cancel' : 'Add Address'}</span>
                  </button>
                </div>

                {showAddrForm ? (
                  <form
                    onSubmit={handleCreateAddress}
                    noValidate
                    className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-4 sm:p-5 flex flex-col gap-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="addr-label"
                          className="text-xs font-bold text-[#101f16]"
                        >
                          Address Label
                        </label>
                        <select
                          id="addr-label"
                          value={addrLabel}
                          onChange={(e) =>
                            setAddrLabel(
                              e.target.value as CustomerAddress['label']
                            )
                          }
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-sm"
                        >
                          <option value="Home">Home</option>
                          <option value="Clinic / Office">Clinic / Office</option>
                          <option value="Family">Family</option>
                        </select>
                      </div>

                      <FormInput
                        id="addr-recipient"
                        label="Recipient Name"
                        required
                        value={addrName}
                        onChange={setAddrName}
                        placeholder="Recipient full name"
                        error={addrTouched ? addrNameError : null}
                      />

                      <FormInput
                        id="addr-phone"
                        label="Phone"
                        type="tel"
                        required
                        value={addrPhone}
                        onChange={setAddrPhone}
                        placeholder="0300-1234567"
                        error={addrTouched ? addrPhoneError : null}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="addr-city"
                          className="text-xs font-bold text-[#101f16]"
                        >
                          City
                        </label>
                        <select
                          id="addr-city"
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-sm"
                        >
                          {PAKISTAN_CITIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <FormInput
                          id="addr-street"
                          label="Street Address & Landmark"
                          required
                          value={addrStreet}
                          onChange={setAddrStreet}
                          placeholder="House / Flat #, Street, Sector / Town"
                          error={addrTouched ? addrStreetError : null}
                        />
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs text-[#404942] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={addrDefault}
                        onChange={(e) => setAddrDefault(e.target.checked)}
                        className="rounded border-[#cbd5ce] text-[#0b4a26]"
                      />
                      <span>Set as default Cash on Delivery address</span>
                    </label>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold"
                      >
                        Save Address
                      </button>
                    </div>
                  </form>
                ) : null}

                {addresses.length === 0 ? (
                  <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-8 text-center flex flex-col items-center gap-2">
                    <MapPin className="w-8 h-8 text-[#0b4a26]" />
                    <p className="text-sm font-extrabold text-[#101f16]">
                      No saved delivery addresses yet
                    </p>
                    <p className="text-xs text-[#404942]">
                      Click &ldquo;Add Address&rdquo; above to save your delivery location.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                          addr.isDefault
                            ? 'border-[#0b4a26] bg-[#f3f8f4]'
                            : 'border-[#dce6de] bg-white'
                        }`}
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4a26]">
                              {addr.label}
                            </span>
                            {addr.isDefault ? (
                              <span className="text-[10px] font-extrabold bg-[#0b4a26] text-white px-2 py-0.5 rounded">
                                Default
                              </span>
                            ) : null}
                          </div>
                          <p className="text-sm font-extrabold text-[#101f16] mt-1">
                            {addr.recipientName}
                          </p>
                          <p className="text-xs text-[#404942]">
                            {addr.streetAddress}, {addr.city}
                          </p>
                          <p className="text-xs font-semibold text-[#101f16] tabular-nums">
                            {addr.phone}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#dce6de]">
                          {!addr.isDefault ? (
                            <button
                              type="button"
                              onClick={() => onSetDefaultAddress(addr.id)}
                              className="text-xs font-bold text-[#0b4a26] hover:underline"
                            >
                              Make Default
                            </button>
                          ) : (
                            <span className="text-[11px] font-semibold text-[#404942]">
                              Active Checkout Default
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteAddress(addr.id)}
                            aria-label={`Delete ${addr.label} address`}
                            className="p-1.5 text-[#707971] hover:text-[#ba1a1a]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* 4. PASSWORD SETTINGS TAB */}
            {activeTab === 'password' ? (
              <div className="flex flex-col gap-5 max-w-lg">
                <div className="border-b border-[#e3ece5] pb-4">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
                    Password &amp; Account Security
                  </h2>
                  <p className="text-xs text-[#707971] mt-1">
                    Update your password using at least 8 characters with mixed case and digits.
                  </p>
                </div>

                {pwdErrorMsg ? (
                  <div
                    role="alert"
                    className="rounded-lg bg-[#fff2f2] border border-[#f5c2c2] px-4 py-3 text-xs font-bold text-[#ba1a1a]"
                  >
                    {pwdErrorMsg}
                  </div>
                ) : null}

                {pwdSavedMsg ? (
                  <div className="rounded-lg bg-[#f3f8f4] border border-[#96d5a9] px-4 py-3 text-xs font-bold text-[#0b4a26] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{pwdSavedMsg}</span>
                  </div>
                ) : null}

                <form
                  onSubmit={handleUpdatePassword}
                  noValidate
                  className="flex flex-col gap-4"
                >
                  <FormInput
                    id="acct-curr-pwd"
                    label="Current Password"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={setCurrentPassword}
                    onBlur={() => setPwdTouched((t) => ({ ...t, current: true }))}
                    placeholder="Enter current password"
                    error={pwdTouched.current ? currPwdError : null}
                  />

                  <FormInput
                    id="acct-new-pwd"
                    label="New Password"
                    type="password"
                    required
                    value={newPassword}
                    onChange={setNewPassword}
                    onBlur={() => setPwdTouched((t) => ({ ...t, next: true }))}
                    placeholder="Minimum 8 characters"
                    error={pwdTouched.next ? newPwdStrength.error : null}
                  />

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

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={isUpdatingPwd}
                      className="px-6 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-colors"
                    >
                      {isUpdatingPwd ? 'Updating Password...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              </div>
            ) : null}

            {/* 5. ADMIN PRODUCT GALLERY MANAGER TAB */}
            {activeTab === 'admin' ? (
              <AdminProductGalleryManager
                profile={profile}
                products={products}
                orders={orders}
                onGoToLogin={onGoToLogin}
                onAdminClaimed={onAdminClaimed}
                onSaveProductGallery={onSaveProductGallery}
                onUpdateProduct={onUpdateProduct}
                onAddNewProduct={onAddNewProduct}
                onDeleteProduct={onDeleteProduct}
                onUpdateOrderStatus={onUpdateOrderStatus}
                onRefreshSale={onRefreshSale}
                onBackToWebsite={onBackHome}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
