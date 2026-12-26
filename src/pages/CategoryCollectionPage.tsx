import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Heart, Star } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import { ALL_PRODUCTS, HEALTH_CATEGORIES } from '../data/catalog';
import { CategoryFilter, NavSectionId, Product } from '../types';

interface CategoryCollectionPageProps {
  allProducts?: Product[];
  title: string;
  subtitle: string;
  activeCategory: CategoryFilter;
  navId?: NavSectionId;
  searchQuery: string;
  wishlistIds?: string[];
  onToggleWishlist?: (productId: string) => void;
  onSelectCategory: (cat: CategoryFilter) => void;
  onBackHome: () => void;
  onOpenProduct: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}

const FILTER_OPTIONS: CategoryFilter[] = [
  'All',
  'Digestion',
  'Joint Care',
  'Vitality',
  'Immunity',
  'Raw Herbs',
  'Herbal Oils',
  'Cooling',
  'Dental',
];

export const CategoryCollectionPage: React.FC<CategoryCollectionPageProps> = ({
  allProducts = ALL_PRODUCTS,
  title,
  subtitle,
  activeCategory,
  navId,
  searchQuery,
  wishlistIds = [],
  onToggleWishlist,
  onSelectCategory,
  onBackHome,
  onOpenProduct,
  onAddToCart,
}) => {
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>(
    'featured'
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeCategory, navId]);

  const products = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let list = allProducts.filter((p) => {
      if (p.isUpcoming) return false;
      const matchesCat =
        activeCategory === 'All' || p.category === activeCategory;
      const matchesNav =
        !navId ||
        navId === 'home' ||
        navId === 'herbal-formulation' ||
        p.navTag === navId ||
        p.category === activeCategory;
      const matchesQuery =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.categoryLabel.toLowerCase().includes(query) ||
        p.ingredients.some((i) => i.toLowerCase().includes(query));
      return (matchesCat || (navId ? matchesNav : false)) && matchesQuery;
    });

    if (activeCategory !== 'All') {
      list = allProducts.filter((p) => {
        if (p.isUpcoming) return false;
        const matchesCat = p.category === activeCategory;
        const matchesQuery =
          !query ||
          p.title.toLowerCase().includes(query) ||
          p.categoryLabel.toLowerCase().includes(query);
        return matchesCat && matchesQuery;
      });
    }

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [allProducts, activeCategory, navId, searchQuery, sortBy]);

  const categorySubtitle =
    HEALTH_CATEGORIES.find((c) => c.filterCategory === activeCategory)?.subtitle ??
    subtitle;

  return (
    <div className="w-full bg-white">
      {/* Category Page Banner */}
      <div className="bg-[#054223] text-white py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-2">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-[#b1f1c3]"
          >
            <button
              type="button"
              onClick={onBackHome}
              className="hover:text-white font-semibold"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#f6c431] font-bold">{title}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
            <div>
              <h1 className="font-display-serif text-2xl sm:text-4xl font-extrabold text-white">
                {title}
              </h1>
              <p className="text-sm text-[#d6ebd9] mt-1">{categorySubtitle}</p>
            </div>

            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-bold w-fit"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Toolbar & Product Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#e3ece5]">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {FILTER_OPTIONS.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#054223] text-white'
                      : 'bg-[#f3f8f4] text-[#101f16] hover:bg-[#e3f1e6]'
                  }`}
                >
                  {cat === 'All' ? 'All Remedies' : cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-[#404942] font-semibold tabular-nums">
              {products.length} Remedies
            </span>
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'featured' | 'price-asc' | 'price-desc'
                )
              }
              className="px-3 py-1.5 rounded-md border border-[#cbd5ce] text-xs font-semibold bg-white"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-10 text-center flex flex-col items-center gap-3">
            <p className="text-base font-bold text-[#101f16]">
              No remedies found in this filter.
            </p>
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="px-4 py-2 rounded-md bg-[#054223] text-white text-xs font-bold"
            >
              View All Remedies
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((product) => {
              const isFav = wishlistIds.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="bg-white rounded-xl p-3 border border-[#dce6de] shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-2.5"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-white border border-[#edf2ee] p-2 flex items-center justify-center">
                      {product.discountPercent ? (
                        <span className="absolute top-2 left-2 z-10 bg-[#e12729] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded tabular-nums">
                          {product.discountPercent}% OFF
                        </span>
                      ) : null}
                      {onToggleWishlist ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            onToggleWishlist(product.id);
                          }}
                          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                          className="absolute top-2 right-2 z-20 w-8 h-8 rounded-full bg-white/95 hover:bg-white shadow-sm border border-gray-200 flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
                          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        >
                          <Heart
                            className={`w-4 h-4 transition-colors ${
                              isFav
                                ? 'fill-red-500 text-red-500'
                                : 'text-gray-400 hover:text-red-500'
                            }`}
                          />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => onOpenProduct(product.id)}
                        className="w-full h-full flex items-center justify-center focus-visible:outline-none"
                      >
                        <ResilientImage
                          src={product.image}
                          alt={product.imageAlt}
                          className="w-full h-full object-contain hover:scale-105 transition-transform duration-200"
                          fallbackLabel={product.title}
                        />
                      </button>
                    </div>

                  <span className="text-[11px] font-bold text-[#054223] mt-1">
                    {product.categoryLabel}
                  </span>

                  <button
                    type="button"
                    onClick={() => onOpenProduct(product.id)}
                    className="text-left"
                  >
                    <h3 className="text-sm font-bold text-[#101f16] hover:text-[#054223] line-clamp-2">
                      {product.title} {product.subtitle}
                    </h3>
                  </button>

                  <div className="flex items-center gap-0.5 text-[#f5b700]">
                    {[0, 1, 2, 3, 4].map((idx) => (
                      <Star key={idx} className="w-3 h-3 fill-[#f5b700]" />
                    ))}
                    <span className="text-[11px] text-[#707971] ml-1 tabular-nums">
                      ({product.reviewsCount})
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-sm font-extrabold text-[#101f16]">
                      Rs. {product.price.toLocaleString()}
                    </span>
                    {product.originalPrice ? (
                      <del className="text-xs text-[#707971]">
                        Rs. {product.originalPrice.toLocaleString()}
                      </del>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddToCart(product)}
                    className="w-full py-2 rounded-md bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold transition-colors"
                  >
                    Add to Cart
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        )}
      </div>
    </div>
  );
};
