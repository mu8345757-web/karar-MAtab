import React, { useMemo, useState } from 'react';
import { Shield, Sparkles } from 'lucide-react';
import {
  computeProductRecommendations,
  formatCurrencyAmount,
  translateUi,
  type CurrencyRateConfig,
  type SupportedCurrency,
  type SupportedLanguage,
} from '../services/advanced2026Math';
import {
  loadBrowsingConsent,
  loadBrowsingHistoryIds,
  saveBrowsingConsent,
} from '../services/advanced2026Service';
import type { OrderReceipt, Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface AIRecommendationsStripProps {
  sourceProduct?: Product | null;
  allProducts: Product[];
  orders?: OrderReceipt[];
  currency: SupportedCurrency;
  rates: CurrencyRateConfig[];
  language: SupportedLanguage;
  onOpenProduct: (productId: string) => void;
}

export const AIRecommendationsStrip: React.FC<AIRecommendationsStripProps> = ({
  sourceProduct,
  allProducts,
  orders = [],
  currency,
  rates,
  language,
  onOpenProduct,
}) => {
  const [consent, setConsent] = useState<boolean>(() => loadBrowsingConsent());
  const [tab, setTab] = useState<'personalized' | 'frequentlyBought' | 'similar' | 'trending'>(
    sourceProduct ? 'frequentlyBought' : 'personalized'
  );

  const recs = useMemo(
    () =>
      computeProductRecommendations({
        sourceProduct,
        allProducts,
        orders,
        browsingHistoryIds: consent ? loadBrowsingHistoryIds() : [],
        consentGranted: consent,
        limit: 4,
      }),
    [sourceProduct, allProducts, orders, consent]
  );

  const items =
    tab === 'frequentlyBought'
      ? recs.frequentlyBoughtTogether
      : tab === 'similar'
      ? recs.similar
      : tab === 'trending'
      ? recs.trending
      : recs.personalized;

  const handleToggleConsent = () => {
    const next = !consent;
    saveBrowsingConsent(next);
    setConsent(next);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#101f16] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#f6c431]" />
            <span>{translateUi('recommendedForYou', language)}</span>
          </h2>
          <p className="text-xs text-[#526558]">
            {recs.isPersonalized
              ? 'Personalized using your consented browsing & order affinity.'
              : 'Showing trending catalog recommendations (enable consent for personalization).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1">
            {[
              { id: 'personalized', label: 'For You' },
              { id: 'frequentlyBought', label: 'Bought Together' },
              { id: 'similar', label: 'Similar' },
              { id: 'trending', label: 'Trending' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                  tab === t.id
                    ? 'bg-[#054223] text-white'
                    : 'bg-[#eff8f3] text-[#054223] hover:bg-[#dff0e6]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleToggleConsent}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#cbe5d5] text-[10px] font-bold text-[#354c3e]"
            title="Toggle personalization consent"
          >
            <Shield className="w-3 h-3" />
            {consent ? 'Privacy: Personalized' : 'Privacy: Guest Only'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onOpenProduct(p.id)}
            className="bg-white rounded-2xl border border-[#dcece3] hover:border-[#054223] p-3 text-left flex flex-col gap-2 shadow-xs transition-all"
          >
            <ResilientImage
              src={p.image}
              alt={p.title}
              className="w-full aspect-square object-cover rounded-xl"
              fallbackLabel="KM"
            />
            <div className="text-[10px] font-bold text-[#526558]">{p.category}</div>
            <div className="text-xs font-extrabold text-[#101f16] line-clamp-1">{p.title}</div>
            <div className="text-sm font-extrabold text-[#054223]">
              {formatCurrencyAmount(p.price, currency, rates)}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
