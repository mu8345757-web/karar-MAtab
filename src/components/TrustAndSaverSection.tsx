import React from 'react';
import { BookOpen, Clock, Headphones, Truck } from 'lucide-react';
import { BULK_SAVER_PRODUCTS, REFILL_PRODUCTS } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface TrustAndSaverSectionProps {
  products?: Product[];
  onOpenProduct: (productId: string) => void;
}

export const TrustAndSaverSection: React.FC<TrustAndSaverSectionProps> = ({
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

  return (
    <section className="w-full bg-[#0b4a26] py-7 sm:py-8 text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-6">
        {/* 4 Trust Pillars Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <Clock className="w-7 h-7 text-[#f6c431] shrink-0" />
            <div className="leading-tight">
              <span className="text-sm font-extrabold block">100%</span>
              <span className="text-xs text-[#d6ebd9]">Herbal Solutions</span>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-3">
            <BookOpen className="w-7 h-7 text-[#f6c431] shrink-0" />
            <div className="leading-tight">
              <span className="text-sm font-extrabold block">360+</span>
              <span className="text-xs text-[#d6ebd9]">Herbal Formulations</span>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-3">
            <Truck className="w-7 h-7 text-[#f6c431] shrink-0" />
            <div className="leading-tight">
              <span className="text-sm font-extrabold block">Cash</span>
              <span className="text-xs text-[#d6ebd9]">on Delivery</span>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-3">
            <Headphones className="w-7 h-7 text-[#f6c431] shrink-0" />
            <div className="leading-tight">
              <span className="text-sm font-extrabold block">24/7</span>
              <span className="text-xs text-[#d6ebd9]">Patient Support</span>
            </div>
          </div>
        </div>

        {/* Two White Cards Side-by-Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left Card: Bulk Saver Herbal Packs */}
          <div className="bg-white text-[#101f16] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
            <h3 className="text-base sm:text-lg font-extrabold text-[#101f16]">
              Bulk Saver Herbal Packs
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {bulkItems.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => onOpenProduct(pack.id)}
                  className="group flex flex-col items-center text-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4a26] rounded-xl p-1"
                >
                  <div className="w-full h-24 rounded-xl border border-[#e1e9e2] bg-white group-hover:bg-[#f4f8f5] flex items-center justify-center overflow-hidden p-1.5 transition-colors">
                    <ResilientImage
                      src={pack.image}
                      alt={pack.imageAlt}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                      fallbackLabel={pack.title}
                    />
                  </div>
                  <span className="text-xs font-extrabold text-[#101f16] tabular-nums">
                    {pack.packLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Right Card: Buy Again / Refill With 50% Off */}
          <div className="bg-white text-[#101f16] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
            <h3 className="text-base sm:text-lg font-extrabold text-[#101f16]">
              Buy Again / Refill With 50% Off
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {refillItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenProduct(item.id)}
                  className="group flex flex-col items-center text-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4a26] rounded-xl p-1"
                >
                  <div className="relative w-full h-24 rounded-xl border border-[#e1e9e2] bg-white overflow-hidden flex items-center justify-center p-1.5">
                    {idx > 0 && item.pill ? (
                      <span className="absolute top-1 left-1/2 -translate-x-1/2 z-10 bg-[#f6c431] text-[#101f16] text-[9px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap shadow-xs">
                        {item.pill}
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
                    {idx === 2 ? 'PACK 1,999' : item.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
