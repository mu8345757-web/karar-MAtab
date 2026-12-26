import React from 'react';
import { ArrowLeftRight, ShoppingCart, Star, Trash2, X } from 'lucide-react';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface CompareProductsModalProps {
  isOpen: boolean;
  language?: 'en' | 'ur';
  products: Product[];
  onClose: () => void;
  onRemoveProduct: (productId: string) => void;
  onClearAll: () => void;
  onAddToCart: (product: Product) => void;
  onOpenProduct: (productId: string) => void;
}

export const CompareProductsModal: React.FC<CompareProductsModalProps> = ({
  isOpen,
  language = 'en',
  products,
  onClose,
  onRemoveProduct,
  onClearAll,
  onAddToCart,
  onOpenProduct,
}) => {
  if (!isOpen) return null;

  const isUrdu = language === 'ur';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compare Products"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#054223] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <ArrowLeftRight className="w-5 h-5 text-[#f6c431]" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">
                {isUrdu ? 'ادویات کا موازنہ کریں' : 'Compare Products'} (
                {products.length}/4)
              </h2>
              <p className="text-[11px] text-white/80">
                {isUrdu
                  ? 'قیمت، مزاج، اجزاء اور ریٹنگ کا ساتھ ساتھ موازنہ کریں'
                  : 'Compare price, temperament (Mizaj), pack size, rating & ingredients'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {products.length > 0 ? (
              <button
                type="button"
                onClick={onClearAll}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
              >
                {isUrdu ? 'سب صاف کریں' : 'Clear All'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Compare Modal"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="flex-1 overflow-auto p-5">
          {products.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center gap-2 text-[#55665c]">
              <ArrowLeftRight className="w-8 h-8 text-[#054223]/50" />
              <p className="text-sm font-bold text-[#101f16]">
                {isUrdu
                  ? 'موازنہ کے لیے کوئی دوا منتخب نہیں کی گئی۔'
                  : 'No products selected for comparison yet.'}
              </p>
              <p className="text-xs">
                {isUrdu
                  ? 'کسی بھی پروڈکٹ کارڈ پر Compare آئیکن دبائیں۔'
                  : 'Click the Compare icon on any product card to add up to 4 items.'}
              </p>
            </div>
          ) : (
            <table className="w-full min-w-[600px] border-collapse text-xs">
              <thead>
                <tr>
                  <th className="w-36 p-3 text-left align-top font-extrabold text-[#404942] bg-[#f4faf6] border border-[#dce6de]">
                    {isUrdu ? 'خصوصیت' : 'Specification'}
                  </th>
                  {products.map((p) => (
                    <th
                      key={p.id}
                      className="p-3 align-top border border-[#dce6de] bg-white relative min-w-[170px]"
                    >
                      <button
                        type="button"
                        onClick={() => onRemoveProduct(p.id)}
                        aria-label={`Remove ${p.title} from compare`}
                        className="absolute top-2 right-2 p-1 rounded-md text-[#ba1a1a] hover:bg-[#fff2f2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenProduct(p.id);
                        }}
                        className="w-full h-28 rounded-xl bg-[#f8faf8] p-2 mb-2 flex items-center justify-center"
                      >
                        <ResilientImage
                          src={p.image}
                          alt={p.imageAlt}
                          className="w-full h-full object-contain"
                          fallbackLabel={p.title}
                        />
                      </button>
                      <p className="text-xs font-extrabold text-[#101f16] text-center leading-snug">
                        {p.title}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-3 font-bold bg-[#f4faf6] border border-[#dce6de] text-[#404942]">
                    Price
                  </td>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className="p-3 text-center border border-[#dce6de]"
                    >
                      <span className="text-sm font-extrabold text-[#054223] tabular-nums">
                        Rs. {p.price.toLocaleString()}
                      </span>
                      {p.originalPrice ? (
                        <span className="block text-[11px] text-[#707971] line-through tabular-nums">
                          Rs. {p.originalPrice.toLocaleString()}
                        </span>
                      ) : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold bg-[#f4faf6] border border-[#dce6de] text-[#404942]">
                    Category
                  </td>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className="p-3 text-center border border-[#dce6de] font-semibold text-[#101f16]"
                    >
                      {p.category}
                      {p.subcategory ? ` / ${p.subcategory}` : ''}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold bg-[#f4faf6] border border-[#dce6de] text-[#404942]">
                    Pack Size
                  </td>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className="p-3 text-center border border-[#dce6de] text-[#101f16]"
                    >
                      {p.packSize}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold bg-[#f4faf6] border border-[#dce6de] text-[#404942]">
                    Mizaj
                  </td>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className="p-3 text-center border border-[#dce6de] text-[#101f16]"
                    >
                      {p.mizaj}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold bg-[#f4faf6] border border-[#dce6de] text-[#404942]">
                    Rating
                  </td>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className="p-3 text-center border border-[#dce6de]"
                    >
                      <span className="inline-flex items-center gap-1 font-bold text-[#101f16]">
                        <Star className="w-3.5 h-3.5 fill-[#f6c431] text-[#f6c431]" />
                        {p.rating.toFixed(1)} ({p.reviewsCount})
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold bg-[#f4faf6] border border-[#dce6de] text-[#404942]">
                    Stock Status
                  </td>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className="p-3 text-center border border-[#dce6de] font-bold"
                    >
                      <span
                        className={
                          p.stockStatus === 'upcoming'
                            ? 'text-[#996b00]'
                            : p.stockStatus === 'low-stock'
                            ? 'text-[#ba1a1a]'
                            : 'text-[#054223]'
                        }
                      >
                        {p.stockStatus === 'upcoming'
                          ? 'Upcoming'
                          : p.stockStatus === 'low-stock'
                          ? 'Low Stock'
                          : 'In Stock'}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold bg-[#f4faf6] border border-[#dce6de] text-[#404942]">
                    Key Ingredients
                  </td>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className="p-3 text-center border border-[#dce6de] text-[#55665c]"
                    >
                      {(p.ingredients ?? []).slice(0, 4).join(', ') || '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold bg-[#f4faf6] border border-[#dce6de] text-[#404942]">
                    Action
                  </td>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className="p-3 text-center border border-[#dce6de]"
                    >
                      <button
                        type="button"
                        onClick={() => onAddToCart(p)}
                        className="w-full py-2 px-3 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>{isUrdu ? 'کارٹ میں شامل کریں' : 'Add to Cart'}</span>
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
