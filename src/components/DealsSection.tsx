import React from 'react';
import { Star } from 'lucide-react';
import { BUNDLE_DEAL_PRODUCTS, SUPER_DEAL_PRODUCTS } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface DealsSectionProps {
  language?: 'en' | 'ur';
  products?: Product[];
  onOpenProduct: (productId: string) => void;
}

export const DealsSection: React.FC<DealsSectionProps> = ({
  language = 'en',
  products,
  onOpenProduct,
}) => {
  const resolveProduct = (base: Product): Product =>
    products?.find((p) => p.id === base.id) ?? base;

  const bundleItems = BUNDLE_DEAL_PRODUCTS.map(resolveProduct);
  const superItems = SUPER_DEAL_PRODUCTS.map(resolveProduct);
  const isUrdu = language === 'ur';

  return (
    <section
      id="deals-section"
      className="w-full bg-[#f3edd6] py-7 sm:py-8"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-5">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#101f16] text-center">
          {isUrdu ? 'بنڈل اور خاص ہربل ڈیلز' : 'Bundle Deals & Herbal Offers'}
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left Card: Bundle Deals */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-[#e8e1c8] flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-extrabold text-[#101f16]">
                {isUrdu ? 'بنڈل ڈیلز' : 'Bundle Deals'}
              </h3>
              <span className="bg-[#f6c431] text-[#101f16] text-xs font-extrabold px-3.5 py-1 rounded-full whitespace-nowrap shrink-0">
                {isUrdu ? '4 آئٹمز کا مکمل پیکیج' : '4-Item Care Bundles'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {bundleItems.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onOpenProduct(card.id)}
                  className="group bg-[#f8f9f8] hover:bg-[#eff6f0] rounded-xl p-2 border border-[#e6ece7] flex flex-col items-center text-center gap-1.5 transition-all hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#054223]"
                >
                  <div className="w-full h-24 rounded-lg overflow-hidden bg-white p-1.5 flex items-center justify-center">
                    <ResilientImage
                      src={card.image}
                      alt={card.imageAlt}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                      fallbackLabel={card.title}
                    />
                  </div>
                  <div className="flex items-center justify-center gap-1 text-[10px] text-[#707971] mt-0.5">
                    <div className="flex items-center text-[#f5b700]">
                      {[0, 1, 2, 3, 4].map((idx) => (
                        <Star
                          key={idx}
                          className="w-2.5 h-2.5 fill-[#f5b700]"
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#101f16] line-clamp-1">
                    {card.title}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-[#054223] tabular-nums">
                    Rs. {card.price.toLocaleString()}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Right Card: Featured Value Deals */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-[#e8e1c8] flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-extrabold text-[#101f16]">
                {isUrdu ? 'رعایتی نسخے' : 'Herbal Saver Deals'}
              </h3>
              <span className="bg-[#054223] text-white text-xs font-extrabold px-3.5 py-1 rounded-full whitespace-nowrap shrink-0">
                {isUrdu ? '50% تک کی بچت' : 'Up to 50% Off'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {superItems.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onOpenProduct(card.id)}
                  className="group bg-[#f8f9f8] hover:bg-[#eff6f0] rounded-xl p-2 border border-[#e6ece7] flex flex-col items-center text-center gap-1.5 transition-all hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#054223]"
                >
                  <div className="relative w-full h-24 rounded-lg overflow-hidden bg-white p-1.5 flex items-center justify-center">
                    {card.discountPercent ? (
                      <span className="absolute top-1.5 left-1.5 z-10 bg-[#e12729] text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                        {card.discountPercent}% Off
                      </span>
                    ) : null}
                    <ResilientImage
                      src={card.image}
                      alt={card.imageAlt}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                      fallbackLabel={card.title}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[#101f16] line-clamp-1">
                    {card.title}
                  </span>
                  <div className="flex flex-wrap items-baseline justify-center gap-1 tabular-nums">
                    <span className="text-xs sm:text-sm font-extrabold text-[#054223]">
                      Rs. {card.price.toLocaleString()}
                    </span>
                    {card.originalPrice ? (
                      <del className="text-[11px] text-[#707971]">
                        Rs. {card.originalPrice.toLocaleString()}
                      </del>
                    ) : null}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
