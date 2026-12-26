import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Sparkles } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import { ALL_PRODUCTS, BASKET_PACKAGES } from '../data/catalog';
import { BasketPackage, Product } from '../types';

interface BasketBuilderPageProps {
  initialBasketId?: string;
  bundles?: BasketPackage[];
  products?: Product[];
  onBackHome: () => void;
  onAddBasketToCart: (
    title: string,
    price: number,
    itemsList: string[],
    image?: string
  ) => void;
}

export const BasketBuilderPage: React.FC<BasketBuilderPageProps> = ({
  initialBasketId,
  bundles = BASKET_PACKAGES,
  products = ALL_PRODUCTS,
  onBackHome,
  onAddBasketToCart,
}) => {
  const [activeBasket, setActiveBasket] = useState<BasketPackage>(
    () => bundles.find((b) => b.id === initialBasketId) ?? bundles[0]
  );

  const availableProducts = products
    .filter((p) => !p.isUpcoming && p.stockStatus !== 'upcoming')
    .slice(0, 12);

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    availableProducts.slice(0, 3).map((p) => p.id)
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [initialBasketId]);

  useEffect(() => {
    const found = bundles.find((b) => b.id === initialBasketId);
    if (found) setActiveBasket(found);
  }, [initialBasketId, bundles]);

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const selectedProducts = availableProducts.filter((p) =>
    selectedIds.includes(p.id)
  );

  return (
    <div className="w-full bg-white">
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
            <span className="text-[#f6c431] font-bold">
              Custom Herbal Basket Builder
            </span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#f6c431] text-[#101f16] text-xs font-extrabold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Pick Any 3 &amp; Save Flat 30%</span>
              </div>
              <h1 className="font-display-serif text-2xl sm:text-4xl font-extrabold text-white">
                Build Your Custom Herbal Basket
              </h1>
              <p className="text-sm text-[#d6ebd9] mt-1">
                Order a Hakeem-curated 3-item basket or pick any 3 formulations below for Rs. 3,999 flat.
              </p>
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

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">
        {/* Curated Preset Baskets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {bundles.map((basket) => {
            const isSelected = activeBasket.id === basket.id;
            return (
              <div
                key={basket.id}
                onClick={() => setActiveBasket(basket)}
                className={`cursor-pointer rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-[#054223] bg-[#f3f8f4] shadow-md'
                    : 'border-[#dce6de] bg-white hover:bg-[#f8faf8]'
                }`}
              >
                <div className="flex flex-col gap-2.5">
                  <div className="h-36 rounded-xl overflow-hidden bg-[#f5eed7] p-2">
                    <ResilientImage
                      src={basket.image}
                      alt={basket.imageAlt}
                      className="w-full h-full object-cover rounded-lg"
                      fallbackLabel={basket.title}
                    />
                  </div>
                  <h2 className="text-sm font-extrabold text-[#101f16]">
                    {basket.title}
                  </h2>
                  <p className="text-xs text-[#404942]">{basket.description}</p>
                  <ul className="flex flex-col gap-1 text-xs text-[#101f16]">
                    {basket.items.map((it) => (
                      <li key={it} className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#054223] shrink-0" />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddBasketToCart(
                      basket.title,
                      basket.price,
                      basket.items,
                      basket.image
                    );
                  }}
                  className="w-full py-2.5 rounded-md bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold"
                >
                  Add Bundle — Rs. {basket.price.toLocaleString()}
                </button>
              </div>
            );
          })}
        </div>

        {/* Custom 3-Item Picker */}
        <div className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#101f16]">
                Or Pick Any 3 Remedies ({selectedIds.length}/3 Selected)
              </h2>
              <p className="text-xs text-[#404942]">
                Selected: {selectedProducts.map((p) => p.title).join(' • ') || 'None'}
              </p>
            </div>
            <button
              type="button"
              disabled={selectedIds.length !== 3}
              onClick={() =>
                onAddBasketToCart(
                  `Custom 3-Item Herbal Basket (${selectedProducts
                    .map((p) => p.title)
                    .join(', ')})`,
                  3999,
                  selectedProducts.map((p) => p.title),
                  activeBasket?.image
                )
              }
              className="px-5 py-2.5 rounded-md bg-[#f6c431] hover:bg-[#ffdb66] disabled:opacity-50 text-[#101f16] text-xs font-extrabold whitespace-nowrap shrink-0"
            >
              Add Custom 3-Item Basket — Rs. 3,999
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {availableProducts.map((prod) => {
              const checked = selectedIds.includes(prod.id);
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => toggleProduct(prod.id)}
                  className={`flex items-center justify-between gap-2.5 p-3 rounded-xl border text-left transition-colors ${
                    checked
                      ? 'border-[#054223] bg-[#e3f1e6]'
                      : 'border-[#dce6de] bg-white hover:bg-[#f3f8f4]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ResilientImage
                      src={prod.image}
                      alt={prod.imageAlt}
                      className="w-10 h-10 object-cover rounded-lg shrink-0"
                      fallbackLabel={prod.title}
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#101f16] block truncate">
                        {prod.title}
                      </span>
                      <span className="text-[11px] text-[#404942]">
                        {prod.category}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-[#054223] text-white'
                        : 'border border-[#cbd5ce]'
                    }`}
                  >
                    {checked ? <Check className="w-3 h-3" /> : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
