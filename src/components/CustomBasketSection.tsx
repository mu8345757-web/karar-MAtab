import React from 'react';
import { motion } from 'motion/react';
import { BASKET_PACKAGES } from '../data/catalog';
import { BasketPackage } from '../types';
import { ResilientImage } from './ResilientImage';

interface CustomBasketSectionProps {
  language?: 'en' | 'ur';
  bundles?: BasketPackage[];
  onCustomizeBasket: (basket: BasketPackage) => void;
}

export const CustomBasketSection: React.FC<CustomBasketSectionProps> = ({
  language = 'en',
  bundles = BASKET_PACKAGES,
  onCustomizeBasket,
}) => {
  const isUrdu = language === 'ur';

  return (
    <section className="w-full bg-[#cde2cf] py-7 sm:py-8 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-6">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.35 }}
          className="text-xl sm:text-2xl font-extrabold text-[#101f16] text-center"
        >
          {isUrdu
            ? 'اپنا کسٹم ہربل باسکٹ بنائیں — کوئی بھی 3 دوائیں منتخب کریں'
            : 'Build Your Custom Herbal Basket — Pick Any 3 & Save 30%'}
        </motion.h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {bundles.map((basket, idx) => (
            <motion.div
              key={basket.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.36,
                delay: idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="flex flex-col items-center text-center gap-2.5"
            >
              <motion.button
                type="button"
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onCustomizeBasket(basket)}
                className="w-full h-36 sm:h-40 rounded-2xl bg-[#f5eed7] p-2.5 shadow-sm hover:shadow-lg border border-[#e3dab9] overflow-hidden group transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#054223]"
              >
                <div className="w-full h-full rounded-xl overflow-hidden bg-white">
                  <ResilientImage
                    src={basket.image}
                    alt={basket.imageAlt}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    fallbackLabel={basket.title}
                  />
                </div>
              </motion.button>

              <h3 className="text-xs sm:text-sm font-extrabold text-[#101f16] leading-snug mt-0.5">
                {basket.title}
              </h3>

              <span className="text-sm font-extrabold text-[#054223] tabular-nums">
                Rs. {basket.price.toLocaleString()}
              </span>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onCustomizeBasket(basket)}
                className="km-btn-shine px-5 py-2 rounded-md bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold transition-colors shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
              >
                {isUrdu ? 'باسکٹ منتخب کریں' : 'Customise Basket'}
              </motion.button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
