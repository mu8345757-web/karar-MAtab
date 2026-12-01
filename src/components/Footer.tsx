import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { LOGO_URL } from '../data/catalog';
import { CategoryFilter, InfoTopic, NavSectionId } from '../types';
import { subscribeNewsletterInSupabase } from '../services/api';
import { ResilientImage } from './ResilientImage';

interface FooterProps {
  onSelectNav: (nav: NavSectionId) => void;
  onSelectCategory: (cat: CategoryFilter) => void;
  onOpenInfoPage: (topic: InfoTopic) => void;
  onOpenAbout: () => void;
  onOpenContact: () => void;
  onOpenAccount: () => void;
  onOpenLogin?: () => void;
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectNav,
  onSelectCategory,
  onOpenInfoPage,
  onOpenAbout,
  onOpenContact,
  onOpenAccount,
  onOpenAdmin,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);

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
    <footer className="w-full bg-[#0b4a26] text-white py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 items-start">
          {/* Col 1: Brand Emblem */}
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
                Karar
              </span>
              <span className="text-lg font-extrabold text-white tracking-tight -mt-0.5">
                Matab
              </span>
            </div>
          </button>

          {/* Col 2: Quick Links */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              Quick Links
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-[#d6ebd9]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectNav('home')}
                  className="hover:text-white transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAbout}
                  className="hover:text-white transition-colors"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenContact}
                  className="hover:text-white transition-colors"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="hover:text-white transition-colors"
                >
                  My Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage('policies')}
                  className="hover:text-white transition-colors"
                >
                  Our Policies
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Health Categories */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              Health Categories
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-[#d6ebd9]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Digestion')}
                  className="hover:text-white transition-colors"
                >
                  Pain &amp; Gut Care
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Joint Care')}
                  className="hover:text-white transition-colors"
                >
                  Joint &amp; Pain Relief
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Vitality')}
                  className="hover:text-white transition-colors"
                >
                  Men&apos;s Vitality
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Immunity')}
                  className="hover:text-white transition-colors"
                >
                  Immunity &amp; Defense
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-[#f6c431] font-bold transition-colors inline-flex items-center gap-1"
                >
                  <span>Admin Panel</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Customer Support & Payment Icons */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              Customer Support
            </h3>
            <div className="flex items-center gap-3 text-xs text-[#d6ebd9]">
              <button
                type="button"
                onClick={() => onOpenInfoPage('faqs')}
                className="hover:text-white transition-colors"
              >
                FAQs
              </button>
              <button
                type="button"
                onClick={() => onOpenInfoPage('shipping')}
                className="hover:text-white transition-colors"
              >
                Shipping &amp; Returns
              </button>
            </div>
            <div className="flex items-center gap-1.5 pt-1">
              <span className="bg-white text-[#1a1f71] text-[10px] font-extrabold px-2 py-1 rounded">
                VISA
              </span>
              <span className="bg-white px-2 py-1 rounded flex items-center gap-0.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#eb001b] inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#f79e1b] -ml-1 inline-block" />
              </span>
              <span className="bg-[#e8f4fa] text-[#006fcf] text-[9px] font-extrabold px-1.5 py-1 rounded leading-none">
                AMEX
              </span>
            </div>
          </div>

          {/* Col 5: Newsletter */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              Newsletter
            </h3>
            {subscribed ? (
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#f6c431] bg-[#07361b] px-3 py-2 rounded-md">
                <Check className="w-4 h-4 shrink-0" />
                <span>Subscribed!</span>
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
                    placeholder="Sign up newsletter"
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
      </div>
    </footer>
  );
};
