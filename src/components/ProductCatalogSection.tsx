import React from 'react';
import { Star } from 'lucide-react';
import { BESTSELLING_PRODUCTS } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface ProductCatalogSectionProps {
  products?: Product[];
  onAddToCart: (product: Product) => void;
  onOpenProduct: (productId: string) => void;
}

export const ProductCatalogSection: React.FC<ProductCatalogSectionProps> = ({
  products,
  onAddToCart,
  onOpenProduct,
}) => {
  const items = BESTSELLING_PRODUCTS.map(
    (base) => products?.find((p) => p.id === base.id) ?? base
  );

  return (
    <section id="all-products" className="w-full bg-white py-7 sm:py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-5">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#101f16] text-center">
          Bestselling Herbal Products &amp; Flash Offers
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {items.map((product) => (
            <article
              key={product.id}
              className="bg-white rounded-xl p-2.5 border border-[#dce6de] shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-2"
            >
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenProduct(product.id)}
                  className="relative w-full h-32 rounded-lg overflow-hidden bg-white border border-[#edf2ee] p-1.5 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4a26]"
                >
                  {product.discountPercent ? (
                    <span className="absolute top-1.5 left-1.5 z-10 bg-[#e12729] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded tabular-nums">
                      {product.discountPercent}% OFF
                    </span>
                  ) : null}
                  <ResilientImage
                    src={product.image}
                    alt={product.imageAlt}
                    className="w-full h-full object-contain hover:scale-105 transition-transform duration-200"
                    fallbackLabel={product.title}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenProduct(product.id)}
                  className="text-left focus-visible:outline-none focus-visible:underline"
                >
                  <h3 className="text-xs font-bold text-[#101f16] leading-snug line-clamp-2 min-h-[32px] hover:text-[#0b4a26]">
                    {product.title} {product.subtitle}
                  </h3>
                </button>

                <div className="flex items-center gap-0.5 text-[#f5b700]">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <Star key={idx} className="w-3 h-3 fill-[#f5b700]" />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <div className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-xs sm:text-sm font-extrabold text-[#101f16]">
                    Rs. {product.price.toLocaleString()}
                  </span>
                  {product.originalPrice ? (
                    <del className="text-[11px] text-[#707971]">
                      Rs. {product.originalPrice.toLocaleString()}
                    </del>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => onAddToCart(product)}
                  className="w-full py-1.5 rounded-md bg-[#0b4a26] hover:bg-[#08381c] text-white text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
                >
                  Add to Cart
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
