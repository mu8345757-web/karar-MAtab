import React from 'react';
import { UPCOMING_PRODUCTS } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface UpcomingSectionProps {
  products?: Product[];
  notifiedIds: string[];
  onOpenProduct: (productId: string) => void;
}

export const UpcomingSection: React.FC<UpcomingSectionProps> = ({
  products,
  notifiedIds,
  onOpenProduct,
}) => {
  const items = UPCOMING_PRODUCTS.map(
    (base) => products?.find((p) => p.id === base.id) ?? base
  );

  return (
    <section className="w-full bg-[#f3e0ab] py-7 sm:py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-5">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#101f16]">
            Upcoming Herbal Formulations
          </h2>
          <p className="text-xs font-semibold text-[#404942] mt-0.5">
            (Coming Soon)
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {items.map((item) => {
            const isNotified = notifiedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="bg-[#fdfbf4] rounded-xl p-3.5 flex items-center gap-3.5 shadow-xs border border-[#e8d59e]"
              >
                <button
                  type="button"
                  onClick={() => onOpenProduct(item.id)}
                  className="w-20 h-20 rounded-lg overflow-hidden bg-white border border-[#ede6ce] p-1 shrink-0 flex items-center justify-center"
                >
                  <ResilientImage
                    src={item.image}
                    alt={item.imageAlt}
                    className="w-full h-full object-contain"
                    fallbackLabel={item.title}
                  />
                </button>

                <div className="flex flex-col justify-between gap-2.5 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(item.id)}
                    className="text-left"
                  >
                    <h3 className="text-xs sm:text-sm font-bold text-[#101f16] hover:text-[#0b4a26] leading-snug line-clamp-2">
                      {item.title} {item.id !== 'upcoming-jawarish-kamal' ? item.subtitle : ''}
                    </h3>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenProduct(item.id)}
                    className="w-full py-1.5 px-3 rounded-md bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
                  >
                    {isNotified ? 'Alert Active • Know More' : 'Know More'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
