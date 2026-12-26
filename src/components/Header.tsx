import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Globe,
  Heart,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  Truck,
  User,
  X,
} from 'lucide-react';
import { ALL_PRODUCTS, LOGO_URL } from '../data/catalog';
import { NavSectionId, Product } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';

interface HeaderProps {
  products?: Product[];
  activeNav: NavSectionId;
  onSelectNav: (nav: NavSectionId) => void;
  onOpenBasketBuilder?: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSubmitSearch: (query: string) => void;
  onOpenProduct: (productId: string) => void;
  cartCount: number;
  onOpenCartPage: () => void;
  wishlistCount?: number;
  onOpenWishlist?: () => void;
  onOpenConsultPage: () => void;
  isSignedIn?: boolean;
  customerName?: string;
  onOpenLogin?: () => void;
  onOpenAccount?: () => void;
  language?: 'en' | 'ur';
  onChangeLanguage?: (lang: 'en' | 'ur') => void;
  onOpenTrackOrders?: () => void;
  onOpenCustomerCare?: () => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  labelUr: string;
}> = [
  {
    id: 'home',
    label: 'Home',
    labelUr: 'ہوم',
  },
  {
    id: 'herbal-formulation',
    label: 'All Formulations',
    labelUr: 'تمام ہربل دوائیں',
  },
  {
    id: 'cooling-tacchch',
    label: 'Digestion & Cooling',
    labelUr: 'معدہ اور جگر',
  },
  {
    id: 'dawaai-badi',
    label: 'Joint Care',
    labelUr: 'جوڑوں کا درد',
  },
  {
    id: 'hakeem-qawwal',
    label: 'Vitality & Majoon',
    labelUr: 'طاقت اور معجون',
  },
  {
    id: 'jin-dantiyan',
    label: 'Oral & Dental Care',
    labelUr: 'دانت اور مسوڑھے',
  },
  {
    id: 'blog',
    label: 'Natural Remedies',
    labelUr: 'قدرتی نسخے',
  },
];

export const Header: React.FC<HeaderProps> = ({
  products = ALL_PRODUCTS,
  activeNav,
  onSelectNav,
  onOpenBasketBuilder,
  searchQuery,
  onSearchChange,
  onSubmitSearch,
  onOpenProduct,
  cartCount,
  onOpenCartPage,
  wishlistCount = 0,
  onOpenWishlist,
  onOpenConsultPage,
  isSignedIn = false,
  customerName,
  onOpenLogin,
  onOpenAccount,
  language = 'en',
  onChangeLanguage,
  onOpenTrackOrders,
  onOpenCustomerCare,
  isDarkMode = false,
  onToggleDarkMode,
}) => {
  const [searchFocused, setSearchFocused] = useState(false);
  const isUrdu = language === 'ur';

  const liveMatches = searchQuery.trim()
    ? products
        .filter(
          (p) =>
            p.title.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
            p.categoryLabel
              .toLowerCase()
              .includes(searchQuery.trim().toLowerCase())
        )
        .slice(0, 5)
    : [];

  const handleToggleLanguage = () => {
    onChangeLanguage?.(language === 'en' ? 'ur' : 'en');
  };

  return (
    <header className="sticky top-0 left-0 w-full z-40 shadow-sm">
      {/* 1. Top Announcement & Utility Bar (#054223) */}
      <div className="bg-[#054223] text-white text-[11px] sm:text-xs font-semibold tracking-wide border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="truncate">
            {isUrdu
              ? 'روپے 2000 سے زائد پر مفت ڈیلیوری | قرار مطب — خالص حکمت، مستند شفا'
              : 'Free Delivery Over Rs. 2,000 | Pure Hikmat, Proven Relief'}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto shrink-0">
            <PWAInstallButton language={language} variant="topbar" />

            {onOpenCustomerCare ? (
              <button
                type="button"
                onClick={onOpenCustomerCare}
                className="hidden lg:inline-flex items-center gap-1 text-[#d6ebd9] hover:text-[#f6c431] transition-colors whitespace-nowrap"
              >
                <span>{isUrdu ? 'رابطہ کریں' : 'Contact Desk'}</span>
              </button>
            ) : null}

            {onOpenTrackOrders ? (
              <button
                type="button"
                onClick={onOpenTrackOrders}
                className="inline-flex items-center gap-1 text-[#d6ebd9] hover:text-[#f6c431] transition-colors whitespace-nowrap"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>{isUrdu ? 'آرڈر ٹریک کریں' : 'Track Order'}</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleToggleLanguage}
              aria-label="Switch language between English and Urdu"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#032e18] border border-[#f6c431]/60 hover:bg-[#0a5a30] text-[#f6c431] text-[11px] font-extrabold transition-colors whitespace-nowrap"
            >
              <Globe className="w-3 h-3" />
              <span>{isUrdu ? 'English' : 'اردو'}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={
                isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={isDarkMode ? 'Light Mode' : 'Dark Mode'}
              className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#032e18] border-[1.5px] border-white/85 hover:border-[#f6c431] shadow-xs transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
            >
              {isDarkMode ? (
                <Sun className="w-3.5 h-3.5 text-[#f6c431]" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[#f6c431]" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. White Main Header Bar */}
      <div className="bg-white border-b border-[#e5ece7]">
        <div className="h-16 max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-2.5 sm:gap-5">
          {/* Left: Leaf Mark + Karar Matab */}
          <button
            type="button"
            onClick={() => onSelectNav('home')}
            className="group flex items-center gap-2.5 shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#054223] rounded-lg p-1 -ml-1"
          >
            <ResilientImage
              src={LOGO_URL}
              alt="Karar Matab Logo"
              className="h-9 w-9 object-contain shrink-0 bg-transparent transition-transform duration-200 group-hover:scale-105"
              fallbackLabel="KM"
            />
            <div className="flex flex-col leading-none">
              <span
                className={`text-base sm:text-xl font-extrabold tracking-tight transition-colors ${
                  isDarkMode ? 'text-[#f6c431]' : 'text-[#054223]'
                }`}
              >
                {isUrdu ? 'قرار مطب' : 'Karar Matab'}
              </span>
              <span className="text-[10px] font-semibold text-[#404942] mt-0.5 hidden sm:block">
                {isUrdu
                  ? 'خالص حکمت، مستند شفا'
                  : 'Pure Hikmat, Proven Relief'}
              </span>
            </div>
          </button>

          {/* Center: Search Bar with Live Dropdown */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearchFocused(false);
              onSubmitSearch(searchQuery);
            }}
            className="flex-1 max-w-xl hidden md:block relative"
          >
            <div className="relative flex items-center w-full">
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() =>
                  window.setTimeout(() => setSearchFocused(false), 180)
                }
                onChange={(e) => {
                  setSearchFocused(true);
                  onSearchChange(e.target.value);
                }}
                aria-label="Search remedies"
                placeholder={
                  isUrdu
                    ? 'دوا، اجزا یا مرض تلاش کریں...'
                    : 'Search herbal formulations, ingredients or ailments...'
                }
                className="w-full pl-4 pr-12 py-2 rounded-md bg-white text-sm text-[#101f16] placeholder:text-[#707971] border border-[#cbd5ce] focus:outline-none focus:border-[#054223] transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-8 p-1 text-[#707971] hover:text-[#054223]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-2.5 p-1 text-[#707971] hover:text-[#054223]"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>

            <AnimatePresence>
              {searchFocused && liveMatches.length > 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-xl border border-[#dce6de] shadow-xl z-50 overflow-hidden"
                >
                  {liveMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={() => {
                        setSearchFocused(false);
                        onOpenProduct(item.id);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#f3f8f4] text-left border-b border-[#eff4f0] last:border-b-0 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ResilientImage
                          src={item.image}
                          alt={item.imageAlt}
                          className="w-9 h-9 object-contain bg-white border border-[#e3ece5] p-0.5 rounded shrink-0"
                          fallbackLabel={item.title}
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-[#101f16] block truncate">
                            {item.title} {item.subtitle}
                          </span>
                          <span className="text-[11px] text-[#707971] block">
                            {item.categoryLabel}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-[#054223] tabular-nums shrink-0">
                        Rs. {item.price.toLocaleString()}
                      </span>
                    </button>
                  ))}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </form>

          {/* Right: Customer Account + Wishlist (White Heart) + Cart + WhatsApp */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => (isSignedIn ? onOpenAccount?.() : onOpenLogin?.())}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap ${
                isDarkMode
                  ? 'border-[#255b3c] text-[#eef7f0] hover:border-[#f6c431]'
                  : 'border-[#cbd5ce] text-[#054223] hover:bg-[#f3f8f4]'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="max-w-[90px] truncate">
                {isSignedIn
                  ? customerName?.split(' ')[0] ||
                    (isUrdu ? 'میرا اکاؤنٹ' : 'Account')
                  : isUrdu
                    ? 'لاگ ان'
                    : 'Sign In'}
              </span>
            </button>

            {/* Heart Button with White Heart Icon */}
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Wishlist with ${wishlistCount} items`}
              title={isUrdu ? 'پسندیدہ دوائیں' : 'My Wishlist'}
              className="relative flex items-center justify-center w-9 h-9 rounded-full bg-[#054223] hover:bg-[#032e18] hover:scale-105 active:scale-95 text-white transition-all shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
              {wishlistCount > 0 ? (
                <span
                  key={wishlistCount}
                  className="animate-counter-bounce absolute -top-1 -right-1 text-[10px] rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center font-bold tabular-nums bg-red-600 text-white shadow-xs ring-2 ring-white"
                >
                  {wishlistCount}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={onOpenCartPage}
              aria-label={`Shopping cart with ${cartCount} items`}
              className={`relative flex items-center justify-center p-1.5 hover:scale-105 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#054223] rounded ${
                isDarkMode
                  ? 'text-[#eef7f0] hover:text-[#f6c431]'
                  : 'text-[#101f16] hover:text-[#054223]'
              }`}
            >
              <ShoppingCart className="w-6 h-6" />
              <span
                key={cartCount}
                className={`animate-counter-bounce absolute -top-1 -right-1.5 text-[10px] rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center font-bold tabular-nums ${
                  isDarkMode
                    ? 'bg-[#f6c431] text-[#101f16]'
                    : 'bg-[#054223] text-white'
                }`}
              >
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenConsultPage}
              className="km-btn-shine px-2.5 sm:px-4 py-2 bg-[#149e49] hover:bg-[#0f853c] active:scale-[0.97] text-white rounded-md text-[11px] sm:text-xs font-bold transition-all shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#054223]"
            >
              {isUrdu ? 'واٹس ایپ / حکیم' : 'Order on WhatsApp'}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-4 pb-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearchFocused(false);
              onSubmitSearch(searchQuery);
            }}
            className="relative flex items-center w-full"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search herbal remedies"
              placeholder={
                isUrdu
                  ? 'یونانی دوائیں تلاش کریں...'
                  : 'Search Unani formulations...'
              }
              className="w-full pl-3.5 pr-9 py-1.5 rounded-md bg-[#f8faf8] text-xs text-[#101f16] placeholder:text-[#707971] border border-[#cbd5ce] focus:outline-none focus:border-[#054223]"
            />
            <button
              type="submit"
              aria-label="Submit mobile search"
              className="absolute right-2.5 p-1 text-[#707971] hover:text-[#054223]"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* 3. Dark Green Category Nav Bar (#054223) */}
      <div className="bg-[#054223]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <nav
            aria-label="Store categories"
            className="flex items-center justify-start lg:justify-center overflow-x-auto no-scrollbar whitespace-nowrap gap-1 sm:gap-2 text-xs font-semibold text-white"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={`px-3.5 py-2.5 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3c13a] ${
                    isActive
                      ? 'bg-[#f6c431] text-[#101f16] font-extrabold rounded-sm'
                      : 'text-white hover:bg-[#032e18]'
                  }`}
                >
                  <span>{isUrdu ? item.labelUr : item.label}</span>
                </button>
              );
            })}
            {onOpenBasketBuilder ? (
              <button
                type="button"
                onClick={onOpenBasketBuilder}
                className="px-3.5 py-2.5 text-[#f6c431] hover:bg-[#032e18] font-bold whitespace-nowrap shrink-0"
              >
                {isUrdu ? 'اپنا باسکٹ بنائیں' : 'Custom Basket'}
              </button>
            ) : null}
          </nav>
        </div>
      </div>
    </header>
  );
};
