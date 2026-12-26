import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Clock, Headphones, Truck } from 'lucide-react';
import { BULK_SAVER_PRODUCTS, REFILL_PRODUCTS } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface TrustAndSaverSectionProps {
  language?: 'en' | 'ur';
  products?: Product[];
  onOpenProduct: (productId: string) => void;
}

export const TrustAndSaverSection: React.FC<TrustAndSaverSectionProps> = ({
  language = 'en',
  products,
  onOpenProduct,
}) => {
  const bulkItems = BULK_SAVER_PRODUCTS.map((base) => {
    const live = products?.find((p) => p.id === base.id);
    return live ? { ...live, packLabel: base.packLabel } : base;
  });
  const refillItems = REFILL_PRODUCTS.map((base) => {
    const live = products?.find((p) => p.id === base.id);
    return live ? { ...live, pill: base.pill } : base;
  });
  const isUrdu = language === 'ur';

  const pillars = [
    {
      icon: Clock,
      stat: '100%',
      label: isUrdu ? 'خالص ہربل علاج' : 'Pure Unani Herbs',
    },
    {
      icon: BookOpen,
      stat: '360+',
      label: isUrdu ? 'مستند فارمولیشنز' : 'Herbal Formulations',
    },
    {
      icon: Truck,
      stat: 'COD',
      label: isUrdu ? 'ملک بھر میں ڈیلیوری' : 'Nationwide Delivery',
    },
    {
      icon: Headphones,
      stat: 'Tabib',
      label: isUrdu ? 'حکیم سے مشورہ' : 'Direct Consultation',
    },
  ];

  return (
    <section className="w-full bg-[#054223] py-7 sm:py-8 text-white overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-6">
        {/* 4 Trust Pillars Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <motion.div
                key={pillar.stat}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.32, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="group flex items-center justify-center sm:justify-start gap-3"
              >
                <Icon className="w-7 h-7 text-[#f6c431] shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
                <div className="leading-tight">
                  <span className="text-sm font-extrabold block">{pillar.stat}</span>
                  <span className="text-xs text-[#d6ebd9]">{pillar.label}</span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Two White Cards Side-by-Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left Card: Bulk Saver Herbal Packs */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white text-[#101f16] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4"
          >
            <h3 className="text-base sm:text-lg font-extrabold text-[#101f16]">
              {isUrdu ? 'بڑے ہربل پیک' : 'Pure Raw Herbs & Bulk Packs'}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {bulkItems.map((pack, idx) => (
                <motion.button
                  key={pack.id}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.28, delay: idx * 0.05 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onOpenProduct(pack.id)}
                  className="group flex flex-col items-center text-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#054223] rounded-xl p-1"
                >
                  <div className="w-full h-24 rounded-xl border border-[#e1e9e2] bg-white group-hover:bg-[#f4f8f5] group-hover:border-[#9ec7ab] flex items-center justify-center overflow-hidden p-1.5 transition-colors">
                    <ResilientImage
                      src={pack.image}
                      alt={pack.imageAlt}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                      fallbackLabel={pack.title}
                    />
                  </div>
                  <span className="text-xs font-extrabold text-[#101f16] line-clamp-1">
                    {pack.title}
                  </span>
                  <span className="text-[11px] font-bold text-[#054223] tabular-nums">
                    Rs. {pack.price.toLocaleString()}
                  </span>
                </motion.button>
              ))}
            </div>
          </motion.div>

          {/* Right Card: Repeat Refill Packs */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white text-[#101f16] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4"
          >
            <h3 className="text-base sm:text-lg font-extrabold text-[#101f16]">
              {isUrdu ? 'ریفل ہربل پیکس' : 'Monthly Refill Formulations'}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {refillItems.map((item, idx) => (
                <motion.button
                  key={item.id}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.28, delay: idx * 0.05 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onOpenProduct(item.id)}
                  className="group flex flex-col items-center text-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#054223] rounded-xl p-1"
                >
                  <div className="relative w-full h-24 rounded-xl border border-[#e1e9e2] bg-white group-hover:border-[#9ec7ab] overflow-hidden flex items-center justify-center p-1.5 transition-colors">
                    {item.discountPercent ? (
                      <span className="absolute top-1 left-1 z-10 bg-[#f6c431] text-[#101f16] text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                        {item.discountPercent}% OFF
                      </span>
                    ) : null}
                    <ResilientImage
                      src={item.image}
                      alt={item.imageAlt}
                      className="w-full h-full object-contain rounded-lg group-hover:scale-105 transition-transform duration-200"
                      fallbackLabel={item.title}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[#101f16] line-clamp-1">
                    {item.title}
                  </span>
                  <span className="text-[11px] font-extrabold text-[#054223] tabular-nums">
                    Rs. {item.price.toLocaleString()}
                  </span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
