import React, { useState } from 'react';
import {
  ChevronDown,
  Globe,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  Truck,
  X,
} from 'lucide-react';
import { ALL_PRODUCTS, LOGO_URL } from '../data/catalog';
import { NavSectionId, Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface HeaderProps {
  products?: Product[];
  activeNav: NavSectionId;
  onSelectNav: (nav: NavSectionId) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSubmitSearch: (query: string) => void;
  onOpenProduct: (productId: string) => void;
  cartCount: number;
  onOpenCartPage: () => void;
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
  tag?: string;
}> = [
  {
    id: 'herbal-formulation',
    label: 'Herbal Formulation',
    labelUr: 'ہربل فارمولیشن',
    tag: '(POT)',
  },
  {
    id: 'jin-dantiyan',
    label: 'Jin Dantiyan',
    labelUr: 'جن دنتیان',
    tag: '(NEW)',
  },
  {
    id: 'cooling-tacchch',
    label: 'Cooling Tacchch (URAD TUKRE)',
    labelUr: 'کولنگ ٹچ (ارد ٹکرے)',
  },
  {
    id: 'dawaai-badi',
    label: 'Dawaai Badi',
    labelUr: 'دوائی بادی',
    tag: '(NEW)',
  },
  {
    id: 'hakeem-qawwal',
    label: 'Hakeem Qawwal',
    labelUr: 'حکیم قوال',
    tag: '(SPECIAL)',
  },
  { id: 'blog', label: 'Blog', labelUr: 'بلاگ' },
];

export const Header: React.FC<HeaderProps> = ({
  products = ALL_PRODUCTS,
  activeNav,
  onSelectNav,
  searchQuery,
  onSearchChange,
  onSubmitSearch,
  onOpenProduct,
  cartCount,
  onOpenCartPage,
  onOpenConsultPage,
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
      {/* 1. Slim Dark Green Top Announcement & Utility Bar */}
      <div className="bg-[#0b4a26] text-white text-[11px] sm:text-xs font-semibold tracking-wide border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="truncate">
            {isUrdu
              ? 'روپے 2000 سے زائد پر مفت ڈیلیوری | 100% خالص یونانی جڑی بوٹیوں کا علاج'
              : 'Free Delivery Over Rs. 2000 | 100% Pure Unani Herbal Care'}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto shrink-0">
            {onOpenCustomerCare ? (
              <button
                type="button"
                onClick={onOpenCustomerCare}
                className="hidden lg:inline-flex items-center gap-1 text-[#d6ebd9] hover:text-[#f6c431] transition-colors whitespace-nowrap"
              >
                <span>{isUrdu ? 'کسٹمر کیئر سپورٹ' : 'Customer Care'}</span>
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
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#073a1d] border border-[#f6c431]/60 hover:bg-[#146537] text-[#f6c431] text-[11px] font-extrabold transition-colors whitespace-nowrap"
            >
              <Globe className="w-3 h-3" />
              <span>{isUrdu ? 'EN' : 'اردو'}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={
                isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={isDarkMode ? 'Light Mode' : 'Dark Mode'}
              className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#0a3f20] border-[1.5px] border-white/85 hover:border-[#f6c431] shadow-xs transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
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
        <div className="h-16 max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-3 sm:gap-5">
          {/* Left: Leaf Mark + Stacked Karar Matab */}
          <button
            type="button"
            onClick={() => onSelectNav('home')}
            className="flex items-center gap-2.5 shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4a26] rounded-lg p-1 -ml-1"
          >
            <div
              className={`flex items-center justify-center shrink-0 transition-all ${
                isDarkMode
                  ? 'w-11 h-11 rounded-full km-logo-badge border-2 border-[#d4e1d8] p-1.5 shadow-sm'
                  : 'h-9 w-9'
              }`}
            >
              <ResilientImage
                src={LOGO_URL}
                alt="Karar Matab Logo"
                className="w-full h-full object-contain"
                fallbackLabel="KM"
              />
            </div>
            <div className="flex flex-col leading-none">
              <span
                className={`text-lg sm:text-xl font-extrabold tracking-tight transition-colors ${
                  isDarkMode ? 'text-[#f6c431]' : 'text-[#0b4a26]'
                }`}
              >
                Karar
              </span>
              <span
                className={`text-lg sm:text-xl font-extrabold tracking-tight -mt-0.5 transition-colors ${
                  isDarkMode ? 'text-[#f6c431]' : 'text-[#0b4a26]'
                }`}
              >
                Matab
              </span>
            </div>
          </button>

          {/* Center: Clean Search Bar with Live Dropdown */}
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
                    ? 'دوا یا مرض تلاش کریں (مثلاً: شربتِ فولاد)...'
                    : 'Search remedies or health goals...'
                }
                className="w-full pl-4 pr-12 py-2 rounded-md bg-white text-sm text-[#101f16] placeholder:text-[#707971] border border-[#cbd5ce] focus:outline-none focus:border-[#0b4a26] transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-8 p-1 text-[#707971] hover:text-[#0b4a26]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-2.5 p-1 text-[#707971] hover:text-[#0b4a26]"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>

            {/* Live Quick-Jump Results Dropdown */}
            {searchFocused && liveMatches.length > 0 ? (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-xl border border-[#dce6de] shadow-xl z-50 overflow-hidden">
                {liveMatches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={() => {
                      setSearchFocused(false);
                      onOpenProduct(item.id);
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#f3f8f4] text-left border-b border-[#eff4f0] last:border-b-0"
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
                    <span className="text-xs font-extrabold text-[#0b4a26] tabular-nums shrink-0">
                      Rs. {item.price.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </form>

          {/* Right: Cart with badge + Green Order on WhatsApp */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenCartPage}
              aria-label={`Shopping cart with ${cartCount} items`}
              className={`relative flex items-center justify-center p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4a26] rounded ${
                isDarkMode
                  ? 'text-[#eef7f0] hover:text-[#f6c431]'
                  : 'text-[#101f16] hover:text-[#0b4a26]'
              }`}
            >
              <ShoppingCart className="w-6 h-6" />
              <span
                className={`absolute -top-1 -right-1.5 text-[10px] rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center font-bold tabular-nums ${
                  isDarkMode
                    ? 'bg-[#f6c431] text-[#101f16]'
                    : 'bg-[#0b4a26] text-white'
                }`}
              >
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenConsultPage}
              className="px-3 sm:px-4 py-2 bg-[#149e49] hover:bg-[#0f853c] text-white rounded-md text-[11px] sm:text-xs font-bold transition-colors shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4a26]"
            >
              {isUrdu ? 'واٹس ایپ پر آرڈر کریں' : 'Order on WhatsApp'}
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
                  : 'Search Unani remedies...'
              }
              className="w-full pl-3.5 pr-9 py-1.5 rounded-md bg-[#f8faf8] text-xs text-[#101f16] placeholder:text-[#707971] border border-[#cbd5ce] focus:outline-none focus:border-[#0b4a26]"
            />
            <button
              type="submit"
              aria-label="Submit mobile search"
              className="absolute right-2.5 p-1 text-[#707971] hover:text-[#0b4a26]"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* 3. Dark Green Category Nav Bar */}
      <div className="bg-[#0b4a26]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <nav
            aria-label="Store categories"
            className="flex items-center justify-start lg:justify-center overflow-x-auto no-scrollbar whitespace-nowrap gap-1 sm:gap-2 text-xs font-semibold text-white"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                activeNav === item.id ||
                (activeNav === 'home' && item.id === 'cooling-tacchch');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={`px-3.5 py-2.5 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3c13a] ${
                    isActive
                      ? 'bg-[#f6c431] text-[#101f16] font-extrabold rounded-sm'
                      : 'text-white hover:bg-[#08381c]'
                  }`}
                >
                  <span>{isUrdu ? item.labelUr : item.label}</span>
                  {item.tag ? (
                    <span
                      className={`text-[10px] font-bold ${
                        isActive ? 'text-[#101f16]' : 'text-[#f6c431]'
                      }`}
                    >
                      {item.tag}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
