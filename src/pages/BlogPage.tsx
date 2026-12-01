import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, ChevronRight } from 'lucide-react';
import { ALL_PRODUCTS, HIKMAT_ARTICLES } from '../data/catalog';
import { Product } from '../types';

interface BlogPageProps {
  products?: Product[];
  initialArticleId?: string;
  onBackHome: () => void;
  onOpenProduct: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}

export const BlogPage: React.FC<BlogPageProps> = ({
  products = ALL_PRODUCTS,
  initialArticleId,
  onBackHome,
  onOpenProduct,
  onAddToCart,
}) => {
  const [selectedId, setSelectedId] = useState(
    initialArticleId ?? HIKMAT_ARTICLES[0].id
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedId]);

  const activeArticle =
    HIKMAT_ARTICLES.find((a) => a.id === selectedId) ?? HIKMAT_ARTICLES[0];

  return (
    <div className="w-full bg-white">
      <div className="bg-[#f3edd6] py-8 border-b border-[#e5dcb8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-2">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-[#404942]"
          >
            <button
              type="button"
              onClick={onBackHome}
              className="hover:text-[#0b4a26] font-semibold"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#0b4a26] font-bold">
              Blog &amp; Hikmat Tips
            </span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
            <div>
              <h1 className="font-display-serif text-2xl sm:text-4xl font-extrabold text-[#101f16]">
                Karar Matab Blog &amp; Hikmat Tips
              </h1>
              <p className="text-sm text-[#404942] mt-1">
                Classical Tibb-e-Unani insights on Mizaj balance, seasonal dietetics, and natural remedies.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-white border border-[#d6cca6] text-[#0b4a26] text-xs font-bold w-fit"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Article List */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#404942]">
            All Clinical Guides
          </h2>
          {HIKMAT_ARTICLES.map((art) => {
            const active = art.id === activeArticle.id;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedId(art.id)}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  active
                    ? 'border-[#0b4a26] bg-[#e3f1e6]'
                    : 'border-[#dce6de] bg-white hover:bg-[#f8faf8]'
                }`}
              >
                <span className="text-[11px] font-bold text-[#0b4a26] block">
                  {art.category} · {art.readTime}
                </span>
                <h3 className="text-sm font-extrabold text-[#101f16] mt-1">
                  {art.title}
                </h3>
                <span className="text-[11px] text-[#707971] mt-1 block">
                  {art.author}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Full Article Reader */}
        <article className="lg:col-span-8 rounded-2xl border border-[#dce6de] bg-white p-6 sm:p-8 flex flex-col gap-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#0b4a26] font-bold">
              <BookOpen className="w-4 h-4" />
              <span>{activeArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.readTime}</span>
            </div>
            <h2 className="font-display-serif text-2xl sm:text-3xl font-extrabold text-[#101f16] mt-2">
              {activeArticle.title}
            </h2>
            <p className="text-xs text-[#707971] mt-1">
              By {activeArticle.author}
            </p>
          </div>

          <p className="text-sm sm:text-base font-medium text-[#101f16] leading-relaxed">
            {activeArticle.excerpt}
          </p>

          {activeArticle.fullBody.map((para) => (
            <p
              key={para}
              className="text-sm text-[#404942] leading-relaxed"
            >
              {para}
            </p>
          ))}

          <div className="bg-[#f3f8f4] border border-[#dce6de] rounded-xl p-4 flex flex-col gap-2.5">
            <h3 className="text-sm font-extrabold text-[#0b4a26]">
              Tabib&apos;s Key Guidance
            </h3>
            <ul className="flex flex-col gap-2">
              {activeArticle.keyTakeaways.map((tip) => (
                <li
                  key={tip}
                  className="flex items-start gap-2 text-xs sm:text-sm text-[#101f16]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0b4a26] shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 border-t border-[#e3ece5] flex flex-col gap-3">
            <h3 className="text-sm font-extrabold text-[#101f16]">
              Recommended Formulations
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeArticle.recommendedProductIds
                .map((id) => products.find((p) => p.id === id))
                .filter((p): p is Product => Boolean(p))
                .map((prod) => (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#dce6de] bg-[#f8faf8]"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenProduct(prod.id)}
                      className="text-left min-w-0"
                    >
                      <span className="text-xs font-extrabold text-[#0b4a26] block truncate hover:underline">
                        {prod.title} {prod.subtitle}
                      </span>
                      <span className="text-xs text-[#404942] tabular-nums">
                        Rs. {prod.price.toLocaleString()}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddToCart(prod)}
                      className="px-3 py-1.5 rounded-md bg-[#0b4a26] text-white text-xs font-bold hover:bg-[#08381c] shrink-0"
                    >
                      Add to Cart
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
