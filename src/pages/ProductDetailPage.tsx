import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  BadgeCheck,
  Bell,
  BellRing,
  CheckCircle2,
  ChevronRight,
  Clock,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  UserCheck,
} from 'lucide-react';
import { ProductImageGallery } from '../components/ProductImageGallery';
import { ProductPersonalizationBox } from '../components/ProductPersonalizationBox';
import { ResilientImage } from '../components/ResilientImage';
import { ALL_PRODUCTS, resolveProductGallery } from '../data/catalog';
import { loadCurrencyRates, loadSelectedCurrency } from '../services/advanced2026Service';
import { loadProductReviews, saveProductReview } from '../services/storeExtras';
import { Product, ProductReview } from '../types';

interface ProductDetailPageProps {
  product: Product;
  allProducts?: Product[];
  language?: 'en' | 'ur';
  isNotified: boolean;
  isWishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
  isCompared?: boolean;
  onToggleCompare?: (productId: string) => void;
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
  language = 'en',
  isNotified,
  isWishlisted = false,
  onToggleWishlist,
  isCompared = false,
  onToggleCompare,
  onToggleNotify,
  onBackHome,
  onOpenCategory,
  onOpenProduct,
  onAddToCart,
  onBuyNow,
  onOrderWhatsApp,
}) => {
  const isUr = language === 'ur';
  const [quantity, setQuantity] = useState(1);
  const [personalizationSurcharge, setPersonalizationSurcharge] = useState(0);
  const activeCurrency = useMemo(() => loadSelectedCurrency(), [product.id]);
  const activeRates = useMemo(() => loadCurrencyRates(), [product.id]);
  const [reviews, setReviews] = useState<ProductReview[]>(() =>
    loadProductReviews(product.id)
  );
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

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
        label: isUr
          ? `آنے والا بیچ (${product.launchDate ?? 'جلد دستیاب'})`
          : `Upcoming Batch (${product.launchDate ?? 'Coming Soon'})`,
        available: false,
        colorClass: 'bg-[#f3edd6] text-[#7b5800] border-[#e5dcb8]',
      };
    }
    const count = product.stockCount ?? 24;
    if (product.stockStatus === 'low-stock' || count <= 5) {
      return {
        label: isUr
          ? `کم اسٹاک — صرف ${count} عدد باقی`
          : `Low Stock — Only ${count} units left`,
        available: true,
        colorClass: 'bg-[#fff7e0] text-[#7b5800] border-[#f6c431]/60',
      };
    }
    return {
      label: isUr
        ? `دستیاب (${count} پیکٹ اسٹاک میں)`
        : `In Stock (${count} available) — Same-Day Dispatch`,
      available: true,
      colorClass: 'bg-[#e3f1e6] text-[#054223] border-[#96d5a9]',
    };
  }, [product, isUr]);

  useEffect(() => {
    setQuantity(1);
    setReviews(loadProductReviews(product.id));
    setReviewNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  const displayReviewsCount = useMemo(() => {
    return Math.max(product.reviewsCount, reviews.length);
  }, [product.reviewsCount, reviews.length]);

  const displayRating = useMemo(() => {
    if (reviews.length === 0) return product.rating;
    const avg =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    return Number(((product.rating + avg) / 2).toFixed(1));
  }, [product.rating, reviews]);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    const author = reviewName.trim() || 'Verified Customer';
    const text = reviewComment.trim();
    if (text.length < 6) {
      setReviewNotice(
        isUr
          ? 'براہ کرم کم از کم مختصر تبصرہ لکھیں۔'
          : 'Please write at least a short review message.'
      );
      return;
    }
    const newReview: ProductReview = {
      id: `rev-${Date.now()}`,
      productId: product.id,
      authorName: author,
      rating: reviewRating,
      comment: text,
      createdAt: new Date().toISOString().slice(0, 10),
      verifiedPurchase: true,
    };
    const next = saveProductReview(newReview);
    setReviews(next);
    setReviewName('');
    setReviewComment('');
    setReviewRating(5);
    setReviewNotice(
      isUr
        ? 'آپ کا ریویو کامیابی سے شامل کر دیا گیا ہے۔'
        : 'Thank you! Your review has been published.'
    );
  };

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
              className="hover:text-[#054223] font-semibold"
            >
              {isUr ? 'ہوم' : 'Home'}
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <button
              type="button"
              onClick={() => onOpenCategory(product.category)}
              className="hover:text-[#054223] font-semibold"
            >
              {product.category}
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#054223] font-bold">{product.title}</span>
          </nav>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#054223] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isUr ? 'اسٹور پر واپس جائیں' : 'Back to Storefront'}</span>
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
              <span className="text-xs font-bold text-[#054223] uppercase tracking-wider">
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
                  <a
                    href="#product-reviews"
                    className="flex items-center gap-1.5 hover:opacity-80"
                  >
                    <div className="flex items-center gap-0.5 text-[#f5b700]">
                      {[0, 1, 2, 3, 4].map((idx) => (
                        <Star
                          key={idx}
                          className={`w-4 h-4 ${
                            idx < Math.round(displayRating)
                              ? 'fill-[#f5b700] text-[#f5b700]'
                              : 'text-[#d0dad2]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-[#101f16] tabular-nums">
                      {displayRating.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#707971] tabular-nums underline-offset-2 hover:underline">
                      ({displayReviewsCount} {isUr ? 'ریویوز' : 'reviews'})
                    </span>
                  </a>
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
              <span className="text-3xl font-extrabold text-[#054223]">
                Rs. {product.price.toLocaleString()}
              </span>
              {product.originalPrice ? (
                <del className="text-base text-[#707971]">
                  Rs. {product.originalPrice.toLocaleString()}
                </del>
              ) : null}
              {product.originalPrice ? (
                <span className="text-xs font-bold text-[#e12729]">
                  {isUr ? 'بچت' : 'Save'} Rs.{' '}
                  {(product.originalPrice - product.price).toLocaleString()}
                </span>
              ) : null}
            </div>

            <p className="text-sm text-[#404942] leading-relaxed">
              {product.description}
            </p>

            {/* Unani Mizaj & Pack Size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#f3f8f4] border border-[#dce6de] rounded-xl p-3.5">
                <span className="font-extrabold text-[#054223] block mb-1">
                  {isUr ? 'یونانی مزاج' : 'Unani Mizaj (Temperament)'}
                </span>
                <span className="text-[#101f16]">{product.mizaj}</span>
              </div>
              <div className="bg-[#f3f8f4] border border-[#dce6de] rounded-xl p-3.5">
                <span className="font-extrabold text-[#054223] block mb-1">
                  {isUr ? 'پیک سائز اور وزن' : 'Pack Format & Weight'}
                </span>
                <span className="text-[#101f16]">{product.packSize}</span>
              </div>
            </div>

            {/* Usage Instructions Card (Istemal ka Tareeqa) */}
            <div className="bg-[#f8faf8] border border-[#dce6de] rounded-xl p-4 flex flex-col gap-2">
              <h2 className="text-xs font-extrabold text-[#054223] uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>
                  {isUr
                    ? 'استعمال کا طریقہ اور خوراک'
                    : 'Istemal ka Tareeqa · Usage & Dosage Guide'}
                </span>
              </h2>
              <ul className="flex flex-col gap-1.5 text-xs sm:text-sm text-[#404942]">
                {usageSteps.map((step) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#054223] mt-2 shrink-0" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Key Botanical Ingredients (Ajza) */}
            <div>
              <span className="text-xs font-extrabold text-[#101f16] block mb-2">
                {isUr
                  ? 'اجزاء (خالص جڑی بوٹیاں)'
                  : 'Ajza · Key Botanical Ingredients'}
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
                      ? 'bg-[#e3f1e6] text-[#054223] border border-[#054223]'
                      : 'bg-[#054223] text-white hover:bg-[#032e18]'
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
                <ProductPersonalizationBox
                  productId={product.id}
                  currency={activeCurrency}
                  rates={activeRates}
                  onChange={(res) => setPersonalizationSurcharge(res.surchargePkr)}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center border border-[#cbd5ce] rounded-lg bg-[#f8faf8]">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="p-3 text-[#054223] hover:bg-[#e3f1e6] rounded-l-lg"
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
                      className="p-3 text-[#054223] hover:bg-[#e3f1e6] rounded-r-lg"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAddToCart(product, quantity)}
                    className="flex-1 min-w-[180px] py-3 px-5 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span className="tabular-nums">
                      {isUr ? 'کارٹ میں شامل کریں' : 'Add to Bag'} — Rs.{' '}
                      {(product.price * quantity + personalizationSurcharge).toLocaleString()}
                    </span>
                  </button>

                  {onToggleWishlist ? (
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label={isWishlisted ? 'Remove from favorites' : 'Add to favorites'}
                      title={isWishlisted ? 'Remove from favorites' : 'Add to favorites'}
                      className={`p-3 rounded-lg border transition-all flex items-center justify-center gap-1.5 font-bold text-xs shrink-0 ${
                        isWishlisted
                          ? 'bg-red-50 border-red-300 text-red-600'
                          : 'bg-white border-[#cbd5ce] text-[#404942] hover:border-red-400 hover:text-red-600'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWishlisted ? 'fill-red-600 text-red-600' : 'text-gray-400'
                        }`}
                      />
                      <span>
                        {isWishlisted
                          ? isUr
                            ? 'پسندیدہ'
                            : 'Wishlisted'
                          : isUr
                          ? 'پسندیدہ'
                          : 'Wishlist'}
                      </span>
                    </button>
                  ) : null}

                  {onToggleCompare ? (
                    <button
                      type="button"
                      onClick={() => onToggleCompare(product.id)}
                      aria-label={isCompared ? 'Remove from compare' : 'Add to compare'}
                      title={isCompared ? 'Remove from compare' : 'Compare product'}
                      className={`p-3 rounded-lg border transition-all flex items-center justify-center gap-1.5 font-bold text-xs shrink-0 ${
                        isCompared
                          ? 'bg-[#054223] border-[#054223] text-[#f6c431]'
                          : 'bg-white border-[#cbd5ce] text-[#404942] hover:border-[#054223] hover:text-[#054223]'
                      }`}
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      <span className="hidden sm:inline">
                        {isCompared
                          ? isUr
                            ? 'منتخب'
                            : 'Compared'
                          : isUr
                          ? 'موازنہ'
                          : 'Compare'}
                      </span>
                    </button>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onBuyNow(product, quantity)}
                    className="py-3 px-5 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs sm:text-sm font-extrabold transition-colors shadow-sm"
                  >
                    {isUr ? 'فوری آرڈر کریں (Express)' : 'Buy Now (Express Checkout)'}
                  </button>
                  {onOrderWhatsApp ? (
                    <button
                      type="button"
                      onClick={onOrderWhatsApp}
                      className="py-3 px-5 rounded-lg bg-[#149e49] hover:bg-[#0f853c] text-white text-xs sm:text-sm font-extrabold transition-colors shadow-sm inline-flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>
                        {isUr ? 'واٹس ایپ پر آرڈر کریں' : 'Order on WhatsApp'}
                      </span>
                    </button>
                  ) : null}
                </div>
              </div>
            )}

            {/* Trust Guarantees */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#e3ece5] text-xs text-[#404942]">
              <div className="flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-[#054223] shrink-0" />
                <span>
                  {isUr ? '100% خالص یونانی جڑی بوٹیاں' : '100% Pure Unani Herbs'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#054223] shrink-0" />
                <span>
                  {isUr
                    ? '2,000 روپے سے زائد پر مفت ڈیلیوری'
                    : 'Free Delivery Over Rs. 2,000'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#054223] shrink-0" />
                <span>
                  {isUr ? 'کیمیکلز اور سٹیرائڈز سے پاک' : 'Zero Synthetic Steroids'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews & Ratings Section (#14) */}
        <section
          id="product-reviews"
          className="pt-6 border-t border-[#e3ece5] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-5 bg-[#f8faf8] border border-[#dce6de] rounded-2xl p-5 flex flex-col gap-3.5">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#101f16]">
                {isUr ? 'کسٹمر ریویوز اور ریٹنگ' : 'Customer Reviews & Ratings'}
              </h2>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="flex items-center gap-0.5 text-[#f5b700]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${
                        n <= Math.round(displayRating)
                          ? 'fill-[#f5b700] text-[#f5b700]'
                          : 'text-[#d0dad2]'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-extrabold text-[#101f16] tabular-nums">
                  {displayRating.toFixed(1)} / 5
                </span>
                <span className="text-xs text-[#707971] tabular-nums">
                  ({displayReviewsCount} {isUr ? 'مصدقہ ریویوز' : 'verified ratings'})
                </span>
              </div>
            </div>

            <form
              onSubmit={handleSubmitReview}
              className="flex flex-col gap-3 pt-2 border-t border-[#dce6de]"
            >
              <span className="text-xs font-extrabold text-[#054223]">
                {isUr ? 'اپنا تجربہ شیئر کریں' : 'Write a Product Review'}
              </span>

              <div>
                <span className="text-[11px] font-bold text-[#404942] block mb-1">
                  {isUr ? 'ریٹنگ منتخب کریں' : 'Your Rating'}
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setReviewRating(starVal)}
                      aria-label={`Rate ${starVal} out of 5`}
                      className="p-1 rounded hover:bg-[#e3f1e6]"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          starVal <= reviewRating
                            ? 'fill-[#f5b700] text-[#f5b700]'
                            : 'text-[#cbd5ce]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder={isUr ? 'آپ کا نام (مثلاً علی احمد)' : 'Your Name & City (e.g. Tariq, Lahore)'}
                className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
              />

              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={
                  isUr
                    ? 'اس دوا کے استعمال کا اپنا تجربہ لکھیں...'
                    : 'Share how this herbal formulation worked for you...'
                }
                className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs text-[#101f16] focus:outline-none focus:border-[#054223]"
              />

              {reviewNotice ? (
                <p className="text-xs font-bold text-[#054223]">{reviewNotice}</p>
              ) : null}

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-xs font-extrabold transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isUr ? 'ریویو شائع کریں' : 'Submit Review'}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-3">
            {reviews.length === 0 ? (
              <div className="rounded-2xl border border-[#dce6de] bg-white p-6 text-xs sm:text-sm text-[#404942]">
                {isUr
                  ? 'اس پراڈکٹ کے لیے پہلا ریویو لکھیں اور دوسروں کی رہنمائی کریں۔'
                  : 'Be the first verified patient or customer to review this classical remedy.'}
              </div>
            ) : (
              reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-xl border border-[#dce6de] bg-white p-4 flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-[#101f16]">
                        {rev.authorName}
                      </span>
                      {rev.verifiedPurchase ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#054223] bg-[#e3f1e6] px-2 py-0.5 rounded">
                          <UserCheck className="w-3 h-3" />
                          <span>{isUr ? 'مصدقہ خریدار' : 'Verified Buyer'}</span>
                        </span>
                      ) : null}
                    </div>
                    <span className="text-[11px] text-[#707971] tabular-nums">
                      {rev.createdAt}
                    </span>
                  </div>

                  <div className="flex items-center gap-0.5 text-[#f5b700]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= rev.rating
                            ? 'fill-[#f5b700] text-[#f5b700]'
                            : 'text-[#d0dad2]'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="text-xs sm:text-sm text-[#404942] leading-relaxed">
                    {rev.comment}
                  </p>
                </article>
              ))
            )}
          </div>
        </section>

        {/* Related Remedies Section */}
        <div className="pt-6 border-t border-[#e3ece5] flex flex-col gap-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#101f16]">
            {isUr ? 'ملتے جلتے یونانی نسخہ جات' : 'Related Classical Formulations'}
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
                  <span className="text-xs font-extrabold text-[#054223] tabular-nums">
                    Rs. {rel.price.toLocaleString()}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddToCart(rel, 1)}
                  className="w-full py-1.5 rounded-md bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold"
                >
                  {isUr ? 'کارٹ میں شامل کریں' : 'Add to Cart'}
                </button>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
