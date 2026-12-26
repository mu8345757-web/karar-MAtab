import React from 'react';
import { Clock, ShoppingCart } from 'lucide-react';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface RecentlyViewedSectionProps {
  language?: 'en' | 'ur';
  products: Product[];
  onOpenProduct: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onClear?: () => void;
}

export const RecentlyViewedSection: React.FC<RecentlyViewedSectionProps> = ({
  language = 'en',
  products,
  onOpenProduct,
  onAddToCart,
  onClear,
}) => {
  if (products.length === 0) return null;
  const isUrdu = language === 'ur';

  return (
    <section className="w-full bg-[#f8faf8] border-t border-[#e3ece5] py-7">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16] flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#054223]" />
            <span>
              {isUrdu ? 'حال ہی میں دیکھی گئی دوائیں' : 'Recently Viewed Products'}
            </span>
          </h2>
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              className="text-xs font-bold text-[#707971] hover:text-[#054223] hover:underline"
            >
              {isUrdu ? 'ہسٹری صاف کریں' : 'Clear'}
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {products.slice(0, 6).map((prod) => (
            <article
              key={prod.id}
              className="bg-white rounded-xl border border-[#dce6de] p-2.5 flex flex-col justify-between gap-2 hover:shadow-sm transition-shadow"
            >
              <button
                type="button"
                onClick={() => onOpenProduct(prod.id)}
                className="w-full h-24 rounded-lg bg-[#f4faf6] flex items-center justify-center p-1.5"
              >
                <ResilientImage
                  src={prod.image}
                  alt={prod.imageAlt}
                  className="w-full h-full object-contain hover:scale-105 transition-transform"
                  fallbackLabel={prod.title}
                />
              </button>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => onOpenProduct(prod.id)}
                  className="text-left text-xs font-extrabold text-[#101f16] line-clamp-2 leading-snug hover:text-[#054223]"
                >
                  {prod.title}
                </button>
                <span className="text-xs font-extrabold text-[#054223] tabular-nums">
                  Rs. {prod.price.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAddToCart(prod)}
                className="w-full py-1.5 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
              >
                <ShoppingCart className="w-3 h-3" />
                <span>{isUrdu ? 'کارٹ' : 'Add'}</span>
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
