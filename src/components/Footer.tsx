import React, { useState } from 'react';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { LOGO_URL } from '../data/catalog';
import { CategoryFilter, InfoTopic, NavSectionId } from '../types';
import { subscribeNewsletterInSupabase } from '../services/api';
import { ResilientImage } from './ResilientImage';

interface FooterProps {
  language?: 'en' | 'ur';
  isSignedIn?: boolean;
  onSelectNav: (nav: NavSectionId) => void;
  onSelectCategory: (cat: CategoryFilter) => void;
  onOpenInfoPage: (topic: InfoTopic) => void;
  onOpenAbout: () => void;
  onOpenContact: () => void;
  onOpenAccount: () => void;
  onOpenLogin?: () => void;
  onOpenTrackOrder?: () => void;
  onOpenConsult?: () => void;
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  language = 'en',
  isSignedIn = false,
  onSelectNav,
  onSelectCategory,
  onOpenInfoPage,
  onOpenAbout,
  onOpenContact,
  onOpenAccount,
  onOpenLogin,
  onOpenTrackOrder,
  onOpenConsult,
  onOpenAdmin,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);
  const isUrdu = language === 'ur';

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubError(null);
    const res = await subscribeNewsletterInSupabase(email);
    if (res.error) {
      setSubError(res.error);
      return;
    }
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="w-full bg-[#054223] text-white py-9">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 items-start">
          {/* Col 1: Brand Emblem & Tagline */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => onSelectNav('home')}
              className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431] rounded"
            >
              <div className="w-11 h-11 rounded-full bg-white km-logo-badge border-2 border-[#d4e1d8] p-1.5 shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                <ResilientImage
                  src={LOGO_URL}
                  alt="Karar Matab Logo"
                  className="w-full h-full object-contain object-right"
                  fallbackLabel="KM"
                />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-lg font-extrabold text-white tracking-tight">
                  {isUrdu ? 'قرار مطب' : 'Karar Matab'}
                </span>
                <span className="text-[11px] font-semibold text-[#f6c431] mt-1">
                  {isUrdu ? 'خالص حکمت، مستند شفا' : 'Pure Hikmat, Proven Relief'}
                </span>
              </div>
            </button>

            <a
              href="https://wa.me/9230011162822"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#f6c431] hover:underline w-fit"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp: +92 300 111-62822</span>
            </a>
          </div>

          {/* Col 2: Quick Links & Account */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              {isUrdu ? 'اہم لنکس' : 'Quick Links'}
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-[#d6ebd9]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectNav('home')}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'ہوم' : 'Home'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAbout}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'ہمارے بارے میں' : 'About Us'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenContact}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'رابطہ کریں' : 'Contact Us'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenConsult}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'حکیم سے مشورہ' : 'Hakeem Consultation'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    isSignedIn
                      ? onOpenAccount()
                      : onOpenLogin
                        ? onOpenLogin()
                        : onOpenAccount()
                  }
                  className="hover:text-white transition-colors"
                >
                  {isSignedIn
                    ? isUrdu
                      ? 'میرا اکاؤنٹ اور آرڈرز'
                      : 'My Account & Orders'
                    : isUrdu
                      ? 'کسٹمر لاگ ان / سائن اپ'
                      : 'Customer Login / Sign Up'}
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Health Categories */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              {isUrdu ? 'صحت کی اقسام' : 'Health Categories'}
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-[#d6ebd9]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Digestion')}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'معدہ اور جگر' : 'Pain & Gut Care'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Joint Care')}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'جوڑوں کا درد' : 'Joint & Pain Relief'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Vitality')}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'طاقت اور معجون' : "Men's Vitality"}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Immunity')}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'قوتِ مدافعت' : 'Immunity & Defense'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-[#f6c431] font-bold transition-colors inline-flex items-center gap-1"
                >
                  <span>{isUrdu ? 'ایڈمن پینل' : 'Admin Panel'}</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Policies & Real Payment Methods */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              {isUrdu ? 'پالیسیاں اور ادائیگی' : 'Policies & Support'}
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-[#d6ebd9]">
              {onOpenTrackOrder ? (
                <li>
                  <button
                    type="button"
                    onClick={onOpenTrackOrder}
                    className="hover:text-white transition-colors"
                  >
                    {isUrdu ? 'آرڈر ٹریک کریں' : 'Track Order'}
                  </button>
                </li>
              ) : null}
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage('privacy')}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'پرائیویسی پالیسی' : 'Privacy Policy'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage('returns')}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'واپسی کی پالیسی' : 'Return Policy'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage('shipping')}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'ڈیلیوری تفصیلات' : 'Shipping Policy'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage('faqs')}
                  className="hover:text-white transition-colors"
                >
                  {isUrdu ? 'عمومی سوالات' : 'FAQs'}
                </button>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-1 pt-1 text-[10px] font-bold">
              <span className="bg-white/15 px-1.5 py-0.5 rounded">COD</span>
              <span className="bg-white/15 px-1.5 py-0.5 rounded">JazzCash</span>
              <span className="bg-white/15 px-1.5 py-0.5 rounded">Easypaisa</span>
              <span className="bg-white/15 px-1.5 py-0.5 rounded">Bank</span>
            </div>
          </div>

          {/* Col 5: Newsletter */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              {isUrdu ? 'نیوز لیٹر' : 'Newsletter'}
            </h3>
            {subscribed ? (
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#f6c431] bg-[#032e18] px-3 py-2 rounded-md">
                <Check className="w-4 h-4 shrink-0" />
                <span>{isUrdu ? 'سبسکرائب ہو گیا!' : 'Subscribed!'}</span>
              </div>
            ) : (
              <>
                <form onSubmit={handleSubscribe} className="flex items-stretch">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (subError) setSubError(null);
                    }}
                    placeholder={isUrdu ? 'ای میل درج کریں' : 'Email for hikmat tips'}
                    aria-label="Sign up newsletter"
                    className="px-3 py-2 rounded-l-md bg-white text-[#101f16] placeholder:text-[#707971] text-xs w-full focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Submit newsletter email"
                    className="bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] px-3 rounded-r-md flex items-center justify-center transition-colors shrink-0"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
                {subError ? (
                  <p className="text-[11px] text-[#ffdb66] leading-snug">
                    {subError}
                  </p>
                ) : null}
              </>
            )}
          </div>
        </div>

        <div className="mt-7 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#d6ebd9]">
          <span>
            &copy; {new Date().getFullYear()} Karar Matab — Pure Unani Herbal Care
          </span>
          <span>Pure Hikmat, Proven Relief</span>
        </div>
      </div>
    </footer>
  );
};
