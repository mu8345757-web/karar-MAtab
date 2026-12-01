import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  BellRing,
  CheckCircle2,
  ChevronRight,
  Clock,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { ProductImageGallery } from '../components/ProductImageGallery';
import { ResilientImage } from '../components/ResilientImage';
import { ALL_PRODUCTS, resolveProductGallery } from '../data/catalog';
import { Product } from '../types';

interface ProductDetailPageProps {
  product: Product;
  allProducts?: Product[];
  isNotified: boolean;
  onToggleNotify: (product: Product) => void;
  onBackHome: () => void;
  onOpenCategory: (category: Product['category']) => void;
  onOpenProduct: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onOrderWhatsApp?: () => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  allProducts = ALL_PRODUCTS,
  isNotified,
  onToggleNotify,
  onBackHome,
  onOpenCategory,
  onOpenProduct,
  onAddToCart,
  onBuyNow,
  onOrderWhatsApp,
}) => {
  const [quantity, setQuantity] = useState(1);

  const galleryImages = useMemo(
    () => resolveProductGallery(product),
    [product]
  );

  const usageSteps = useMemo(() => {
    if (product.usageInstructions && product.usageInstructions.length > 0) {
      return product.usageInstructions;
    }
    return [
      product.dosage,
      'Take consistently at the recommended time with lukewarm water, milk, or as guided by a qualified Tabib.',
      'Store tightly sealed in a cool, dry place away from direct sunlight and moisture.',
    ];
  }, [product]);

  const stockInfo = useMemo(() => {
    if (product.isUpcoming || product.stockStatus === 'upcoming') {
      return {
        label: `Upcoming Batch (${product.launchDate ?? 'Coming Soon'})`,
        available: false,
        colorClass: 'bg-[#f3edd6] text-[#7b5800] border-[#e5dcb8]',
      };
    }
    if (product.stockStatus === 'low-stock') {
      return {
        label: `Low Stock — ${product.stockCount ?? 5} jars left in current batch`,
        available: true,
        colorClass: 'bg-[#fff7e0] text-[#7b5800] border-[#f6c431]/60',
      };
    }
    return {
      label: 'In Stock — Ready for Same-Day Dispatch',
      available: true,
      colorClass: 'bg-[#e3f1e6] text-[#0b4a26] border-[#96d5a9]',
    };
  }, [product]);

  useEffect(() => {
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  const relatedProducts = allProducts
    .filter(
      (p) => p.id !== product.id && p.category === product.category && !p.isUpcoming
    )
    .slice(0, 4);

  const fallbackRelated =
    relatedProducts.length >= 4
      ? relatedProducts
      : [
          ...relatedProducts,
          ...allProducts.filter(
            (p) =>
              p.id !== product.id &&
              !p.isUpcoming &&
              !relatedProducts.some((r) => r.id === p.id)
          ),
        ].slice(0, 4);

  return (
    <div className="w-full bg-white py-6 sm:py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-8">
        {/* Breadcrumb & Back */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e3ece5]">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[#404942]"
          >
            <button
              type="button"
              onClick={onBackHome}
              className="hover:text-[#0b4a26] font-semibold"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <button
              type="button"
              onClick={() => onOpenCategory(product.category)}
              className="hover:text-[#0b4a26] font-semibold"
            >
              {product.category}
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#0b4a26] font-bold">{product.title}</span>
          </nav>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0b4a26] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Storefront</span>
          </button>
        </div>

        {/* Main Two-Column PDP Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sticky Multi-Image Gallery */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <ProductImageGallery
              productId={product.id}
              productTitle={`${product.title} ${product.subtitle}`.trim()}
              images={galleryImages}
              discountPercent={product.discountPercent}
              isUpcoming={product.isUpcoming}
            />
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div>
              <span className="text-xs font-bold text-[#0b4a26] uppercase tracking-wider">
                {product.categoryLabel} · {product.packSize}
              </span>
              <h1 className="font-display-serif text-2xl sm:text-4xl font-extrabold text-[#101f16] mt-1">
                {product.title}{' '}
                <span className="text-[#404942] font-semibold text-xl sm:text-2xl">
                  {product.subtitle}
                </span>
              </h1>

              <div className="flex flex-wrap items-center gap-3 mt-2.5">
                {!product.isUpcoming ? (
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-0.5 text-[#f5b700]">
                      {[0, 1, 2, 3, 4].map((idx) => (
                        <Star key={idx} className="w-4 h-4 fill-[#f5b700]" />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-[#101f16] tabular-nums">
                      {product.rating.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#707971] tabular-nums">
                      ({product.reviewsCount} reviews)
                    </span>
                  </div>
                ) : null}

                {/* Stock Status Indicator */}
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold ${stockInfo.colorClass}`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{stockInfo.label}</span>
                </span>
              </div>
            </div>

            {/* Pricing */}
            <div className="flex items-baseline gap-3 tabular-nums pb-4 border-b border-[#e3ece5]">
              <span className="text-3xl font-extrabold text-[#0b4a26]">
                Rs. {product.price.toLocaleString()}
              </span>
              {product.originalPrice ? (
                <del className="text-base text-[#707971]">
                  Rs. {product.originalPrice.toLocaleString()}
                </del>
              ) : null}
              {product.originalPrice ? (
                <span className="text-xs font-bold text-[#e12729]">
                  Save Rs. {(product.originalPrice - product.price).toLocaleString()}
                </span>
              ) : null}
            </div>

            <p className="text-sm text-[#404942] leading-relaxed">
              {product.description}
            </p>

            {/* Unani Mizaj & Pack Size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#f3f8f4] border border-[#dce6de] rounded-xl p-3.5">
                <span className="font-extrabold text-[#0b4a26] block mb-1">
                  Unani Mizaj (Temperament)
                </span>
                <span className="text-[#101f16]">{product.mizaj}</span>
              </div>
              <div className="bg-[#f3f8f4] border border-[#dce6de] rounded-xl p-3.5">
                <span className="font-extrabold text-[#0b4a26] block mb-1">
                  Pack Format &amp; Weight
                </span>
                <span className="text-[#101f16]">{product.packSize}</span>
              </div>
            </div>

            {/* Usage Instructions Card */}
            <div className="bg-[#f8faf8] border border-[#dce6de] rounded-xl p-4 flex flex-col gap-2">
              <h2 className="text-xs font-extrabold text-[#0b4a26] uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>Usage Instructions &amp; Dosage Guide</span>
              </h2>
              <ul className="flex flex-col gap-1.5 text-xs sm:text-sm text-[#404942]">
                {usageSteps.map((step) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0b4a26] mt-2 shrink-0" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Key Botanical Ingredients */}
            <div>
              <span className="text-xs font-extrabold text-[#101f16] block mb-2">
                Key Botanical Ingredients
              </span>
              <div className="flex flex-wrap gap-2">
                {product.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="text-xs bg-[#f3edd6] text-[#101f16] font-semibold px-3 py-1 rounded-md"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            </div>

            {/* Purchase Controls */}
            {!stockInfo.available ? (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onToggleNotify(product)}
                  className={`w-full sm:w-auto px-6 py-3 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                    isNotified
                      ? 'bg-[#e3f1e6] text-[#0b4a26] border border-[#0b4a26]'
                      : 'bg-[#0b4a26] text-white hover:bg-[#08381c]'
                  }`}
                >
                  {isNotified ? (
                    <>
                      <BellRing className="w-4 h-4" />
                      <span>Batch Launch Alert Active</span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-4 h-4" />
                      <span>Notify Me When Batch Launches</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center border border-[#cbd5ce] rounded-lg bg-[#f8faf8]">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="p-3 text-[#0b4a26] hover:bg-[#e3f1e6] rounded-l-lg"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 text-sm font-extrabold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      className="p-3 text-[#0b4a26] hover:bg-[#e3f1e6] rounded-r-lg"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAddToCart(product, quantity)}
                    className="flex-1 min-w-[200px] py-3 px-5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span className="tabular-nums">
                      Add to Bag — Rs. {(product.price * quantity).toLocaleString()}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onBuyNow(product, quantity)}
                    className="py-3 px-5 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs sm:text-sm font-extrabold transition-colors shadow-sm"
                  >
                    Buy Now (Express Checkout)
                  </button>
                  {onOrderWhatsApp ? (
                    <button
                      type="button"
                      onClick={onOrderWhatsApp}
                      className="py-3 px-5 rounded-lg bg-[#149e49] hover:bg-[#0f853c] text-white text-xs sm:text-sm font-extrabold transition-colors shadow-sm inline-flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Order on WhatsApp</span>
                    </button>
                  ) : null}
                </div>
              </div>
            )}

            {/* Trust Guarantees */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#e3ece5] text-xs text-[#404942]">
              <div className="flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-[#0b4a26] shrink-0" />
                <span>100% Pure Unani Herbs</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#0b4a26] shrink-0" />
                <span>Free Delivery Over Rs. 2,000</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0b4a26] shrink-0" />
                <span>Zero Synthetic Steroids</span>
              </div>
            </div>
          </div>
        </div>

        {/* Related Remedies Section */}
        <div className="pt-6 border-t border-[#e3ece5] flex flex-col gap-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
            Related Classical Formulations
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {fallbackRelated.map((rel) => (
              <article
                key={rel.id}
                className="bg-white rounded-xl p-3 border border-[#dce6de] shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onOpenProduct(rel.id)}
                  className="text-left flex flex-col gap-1.5"
                >
                  <div className="w-full aspect-square rounded-lg overflow-hidden bg-white border border-[#edf2ee] p-2 flex items-center justify-center">
                    <ResilientImage
                      src={rel.image}
                      alt={rel.imageAlt}
                      className="w-full h-full object-contain hover:scale-105 transition-transform duration-200"
                      fallbackLabel={rel.title}
                    />
                  </div>
                  <h3 className="text-xs font-bold text-[#101f16] line-clamp-2 mt-1">
                    {rel.title} {rel.subtitle}
                  </h3>
                  <span className="text-xs font-extrabold text-[#0b4a26] tabular-nums">
                    Rs. {rel.price.toLocaleString()}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddToCart(rel, 1)}
                  className="w-full py-1.5 rounded-md bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold"
                >
                  Add to Cart
                </button>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
