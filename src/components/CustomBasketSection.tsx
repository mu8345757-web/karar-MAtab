import React from 'react';
import { BASKET_PACKAGES } from '../data/catalog';
import { BasketPackage } from '../types';
import { ResilientImage } from './ResilientImage';

interface CustomBasketSectionProps {
  onCustomizeBasket: (basket: BasketPackage) => void;
}

export const CustomBasketSection: React.FC<CustomBasketSectionProps> = ({
  onCustomizeBasket,
}) => {
  return (
    <section className="w-full bg-[#cde2cf] py-7 sm:py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#101f16] text-center">
          Build Your Custom Herbal Basket — Pick Any 3 &amp; Save 30%
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {BASKET_PACKAGES.map((basket) => (
            <div
              key={basket.id}
              className="flex flex-col items-center text-center gap-2.5"
            >
              {/* Warm Cream Image Frame */}
              <button
                type="button"
                onClick={() => onCustomizeBasket(basket)}
                className="w-full h-36 sm:h-40 rounded-2xl bg-[#f5eed7] p-2.5 shadow-sm border border-[#e3dab9] overflow-hidden group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4a26]"
              >
                <div className="w-full h-full rounded-xl overflow-hidden bg-white">
                  <ResilientImage
                    src={basket.image}
                    alt={basket.imageAlt}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    fallbackLabel={basket.title}
                  />
                </div>
              </button>

              <h3 className="text-xs sm:text-sm font-extrabold text-[#101f16] leading-snug mt-0.5">
                {basket.title}
              </h3>

              <span className="text-sm font-extrabold text-[#101f16] tabular-nums">
                Rs. {basket.price.toLocaleString()}
              </span>

              <button
                type="button"
                onClick={() => onCustomizeBasket(basket)}
                className="px-5 py-2 rounded-md bg-[#0b4a26] hover:bg-[#07361b] text-white text-xs font-bold transition-colors shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
              >
                Customise Basket
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
