import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeftRight, ArrowRight, Heart, Star } from 'lucide-react';
import { BESTSELLING_PRODUCTS } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface ProductCatalogSectionProps {
  language?: 'en' | 'ur';
  products?: Product[];
  wishlistIds?: string[];
  onToggleWishlist?: (productId: string) => void;
  compareIds?: string[];
  onToggleCompare?: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onOpenProduct: (productId: string) => void;
  onBrowseAll?: () => void;
}

export const ProductCatalogSection: React.FC<ProductCatalogSectionProps> = ({
  language = 'en',
  products,
  wishlistIds = [],
  onToggleWishlist,
  compareIds = [],
  onToggleCompare,
  onAddToCart,
  onOpenProduct,
  onBrowseAll,
}) => {
  const isUrdu = language === 'ur';
  const items = BESTSELLING_PRODUCTS.map(
    (base) => products?.find((p) => p.id === base.id) ?? base
  );

  return (
    <section id="all-products" className="w-full bg-white py-7 sm:py-8 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-5">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.35 }}
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#101f16]">
            {isUrdu
              ? 'مشہور اور خاص یونانی دوائیں'
              : 'Featured Herbal Formulations'}
          </h2>
          {onBrowseAll ? (
            <button
              type="button"
              onClick={onBrowseAll}
              className="group inline-flex items-center gap-1.5 text-xs font-extrabold text-[#054223] hover:underline"
            >
              <span>
                {isUrdu ? 'تمام دوائیں اور فلٹرز دیکھیں' : 'Search, Filter & Sort All'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          ) : null}
        </motion.div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {items.map((product, idx) => {
            const isFav = wishlistIds.includes(product.id);
            const isCompared = compareIds.includes(product.id);
            return (
              <motion.article
                key={product.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.32,
                  delay: (idx % 6) * 0.05,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="km-product-card bg-white rounded-xl p-2.5 border border-[#dce6de] hover:border-[#9ec7ab] shadow-xs flex flex-col justify-between gap-2"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="relative w-full h-32 rounded-lg overflow-hidden bg-white border border-[#edf2ee] p-1.5 flex items-center justify-center">
                    {product.discountPercent ? (
                      <span className="absolute top-1.5 left-1.5 z-10 bg-[#e12729] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded tabular-nums">
                        {product.discountPercent}% OFF
                      </span>
                    ) : null}
                    <div className="absolute top-1.5 right-1.5 z-20 flex flex-col gap-1">
                      {onToggleWishlist ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            onToggleWishlist(product.id);
                          }}
                          aria-label={isFav ? 'Remove from wishlist' : 'Add to wishlist'}
                          className="w-7 h-7 rounded-full bg-white/95 hover:bg-white shadow-sm border border-gray-200 flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
                          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isFav
                                ? 'fill-red-500 text-red-500 scale-110'
                                : 'text-gray-400 hover:text-red-500'
                            }`}
                          />
                        </button>
                      ) : null}
                      {onToggleCompare ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            onToggleCompare(product.id);
                          }}
                          aria-label={isCompared ? 'Remove from compare' : 'Add to compare'}
                          className={`w-7 h-7 rounded-full shadow-sm border flex items-center justify-center hover:scale-110 active:scale-95 transition-all ${
                            isCompared
                              ? 'bg-[#054223] border-[#054223] text-[#f6c431]'
                              : 'bg-white/95 hover:bg-white border-gray-200 text-gray-500 hover:text-[#054223]'
                          }`}
                          title={isCompared ? 'Remove from compare' : 'Compare product'}
                        >
                          <ArrowLeftRight className="w-3 h-3" />
                        </button>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product.id)}
                      className="w-full h-full flex items-center justify-center focus-visible:outline-none"
                    >
                      <ResilientImage
                        src={product.image}
                        alt={product.imageAlt}
                        className="w-full h-full object-contain"
                        fallbackLabel={product.title}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenProduct(product.id)}
                    className="text-left focus-visible:outline-none focus-visible:underline"
                  >
                    <h3 className="text-xs font-bold text-[#101f16] leading-snug line-clamp-2 min-h-[32px] hover:text-[#054223] transition-colors">
                      {product.title} {product.subtitle}
                    </h3>
                  </button>

                  <div className="flex items-center gap-0.5 text-[#f5b700]">
                    {[0, 1, 2, 3, 4].map((starIdx) => (
                      <Star key={starIdx} className="w-3 h-3 fill-[#f5b700]" />
                    ))}
                    <span className="text-[10px] text-[#707971] ml-1 tabular-nums">
                      ({product.reviewsCount})
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-xs sm:text-sm font-extrabold text-[#054223]">
                      Rs. {product.price.toLocaleString()}
                    </span>
                    {product.originalPrice ? (
                      <del className="text-[11px] text-[#707971]">
                        Rs. {product.originalPrice.toLocaleString()}
                      </del>
                    ) : null}
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => onAddToCart(product)}
                    className="km-btn-shine w-full py-1.5 rounded-md bg-[#054223] hover:bg-[#032e18] text-white text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
                  >
                    {isUrdu ? 'کارٹ میں شامل کریں' : 'Add to Cart'}
                  </motion.button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
