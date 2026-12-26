import React, { useMemo, useState } from 'react';
import { Mic, MicOff, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  formatCurrencyAmount,
  runSmartSearch,
  type CurrencyRateConfig,
  type SupportedCurrency,
  type SupportedLanguage,
} from '../services/advanced2026Math';
import { loadRecentSearches, pushRecentSearch } from '../services/advanced2026Service';
import type { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface SmartVoiceSearchModalProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  currency: SupportedCurrency;
  rates: CurrencyRateConfig[];
  language: SupportedLanguage;
  onOpenProduct: (productId: string) => void;
}

const POPULAR_SEARCHES = ['Immunity', 'Digestion', 'Majoon', 'Joint Care', 'Dental', 'Cooling'];

export const SmartVoiceSearchModal: React.FC<SmartVoiceSearchModalProps> = ({
  open,
  onClose,
  products,
  currency,
  rates,
  language,
  onOpenProduct,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'price-asc' | 'price-desc' | 'rating'>('relevance');
  const [recent, setRecent] = useState<string[]>(() => loadRecentSearches());
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const searchResult = useMemo(
    () =>
      runSmartSearch(products, query, {
        category,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        inStockOnly,
        sortBy,
      }),
    [products, query, category, maxPrice, inStockOnly, sortBy]
  );

  if (!open) return null;

  const startVoiceSearch = () => {
    setVoiceNote(null);
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNote('Voice search is not supported in this browser. Please type your search above.');
      return;
    }

    try {
      const recognition = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onstart: () => void;
        onend: () => void;
        onerror: (e: { error: string }) => void;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        start: () => void;
      };
      recognition.lang = language === 'ur' ? 'ur-PK' : language === 'ar' ? 'ar-SA' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = (ev) => {
        setListening(false);
        setVoiceNote(`Microphone error: ${ev.error}. You can edit or type your query manually.`);
      };
      recognition.onresult = (ev) => {
        const transcript = ev.results[0]?.[0]?.transcript || '';
        if (transcript) {
          setQuery(transcript);
          setRecent(pushRecentSearch(transcript));
          setVoiceNote(`Recognized: "${transcript}" — you can edit it above anytime.`);
        }
      };
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNote('Could not start microphone. Please allow microphone permission or use text search.');
    }
  };

  const handleSelectQuery = (q: string) => {
    setQuery(q);
    setRecent(pushRecentSearch(q));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center p-4 pt-12 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-[#cbe5d5] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#e6f0ea] flex items-center gap-2.5">
          <Search className="w-5 h-5 text-[#054223] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                setRecent(pushRecentSearch(query));
              }
            }}
            placeholder="Search by product name, SKU, category, or tags..."
            className="flex-1 text-sm font-semibold focus:outline-none"
          />
          <button
            type="button"
            onClick={startVoiceSearch}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-colors ${
              listening
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-[#eff8f3] text-[#054223] hover:bg-[#dff0e6]'
            }`}
            title="Voice Search"
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span className="hidden sm:inline">{listening ? 'Listening...' : 'Voice'}</span>
          </button>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-[#f4faf6]">
            <X className="w-4 h-4" />
          </button>
        </div>

        {voiceNote ? (
          <div className="px-5 py-2 bg-[#f1faf5] text-[#054223] text-xs font-semibold border-b border-[#dcece3]">
            {voiceNote}
          </div>
        ) : null}

        {/* Filters */}
        <div className="px-5 py-3 bg-[#f8fcfa] border-b border-[#e6f0ea] flex flex-wrap items-center gap-2 text-xs">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#526558]" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-2.5 py-1 rounded-lg border border-[#cbe5d5] bg-white font-bold"
          >
            {['All', 'Immunity', 'Vitality', 'Digestion', 'Joint Care', 'Raw Herbs', 'Herbal Oils', 'Cooling', 'Dental'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            placeholder="Max Price (PKR)"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-32 px-2.5 py-1 rounded-lg border border-[#cbe5d5] bg-white"
          />
          <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
            />
            In Stock Only
          </label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="ml-auto px-2.5 py-1 rounded-lg border border-[#cbe5d5] bg-white font-bold"
          >
            <option value="relevance">Sort: Relevance</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>

        {/* Typo correction */}
        {searchResult.correctedQuery ? (
          <div className="px-5 py-2 bg-amber-50 text-amber-900 text-xs font-medium border-b border-amber-200">
            Showing closest match for <strong>"{searchResult.correctedQuery}"</strong>
          </div>
        ) : null}

        {/* Popular & Recent Searches */}
        {!query.trim() ? (
          <div className="px-5 py-3 border-b border-[#e6f0ea] flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#526558] mr-1">Popular:</span>
              {POPULAR_SEARCHES.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleSelectQuery(tag)}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#eff8f3] text-[#054223] hover:bg-[#dff0e6]"
                >
                  {tag}
                </button>
              ))}
            </div>
            {recent.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#526558] mr-1">Recent:</span>
                {recent.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleSelectQuery(tag)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-[#dcece3] text-[#354c3e]"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Results */}
        <div className="max-h-[52vh] overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {searchResult.results.length === 0 ? (
            <p className="col-span-full text-center text-xs text-[#526558] py-8">
              No matching formulations found. Try a broader term or adjust filters.
            </p>
          ) : (
            searchResult.results.slice(0, 12).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  if (query.trim()) setRecent(pushRecentSearch(query));
                  onOpenProduct(p.id);
                  onClose();
                }}
                className="flex items-center gap-3 p-2.5 rounded-2xl border border-[#e0efe6] hover:border-[#054223] text-left transition-colors"
              >
                <ResilientImage
                  src={p.image}
                  alt={p.title}
                  className="w-14 h-14 rounded-xl object-cover shrink-0"
                  fallbackLabel="KM"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold truncate text-[#101f16]">{p.title}</div>
                  <div className="text-[10px] text-[#526558]">
                    {p.category} · SKU: {p.sku || p.id.toUpperCase()}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#054223]">
                      {formatCurrencyAmount(p.price, currency, rates)}
                    </span>
                    <span
                      className={`text-[10px] font-bold ${
                        p.isUpcoming ? 'text-amber-700' : (p.stockCount ?? 20) > 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {p.isUpcoming ? 'Upcoming' : (p.stockCount ?? 20) > 0 ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
