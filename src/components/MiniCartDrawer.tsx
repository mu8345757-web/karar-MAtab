import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  Clock,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { CartItem, Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface MiniCartDrawerProps {
  isOpen: boolean;
  language?: 'en' | 'ur';
  items: CartItem[];
  savedForLater: CartItem[];
  recentlyViewed: Product[];
  abandonedCount?: number;
  onClose: () => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onSaveForLater: (id: string) => void;
  onMoveSavedToCart: (id: string) => void;
  onRemoveSavedItem: (id: string) => void;
  onRestoreAbandoned?: () => void;
  onDismissAbandoned?: () => void;
  onOpenProduct: (productId: string) => void;
  onQuickAddProduct: (product: Product) => void;
  onProceedToCheckout: () => void;
  onOpenWishlist: () => void;
}

const FREE_DELIVERY_THRESHOLD = 2500;

export const MiniCartDrawer: React.FC<MiniCartDrawerProps> = ({
  isOpen,
  language = 'en',
  items,
  savedForLater,
  recentlyViewed,
  abandonedCount = 0,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onSaveForLater,
  onMoveSavedToCart,
  onRemoveSavedItem,
  onRestoreAbandoned,
  onDismissAbandoned,
  onOpenProduct,
  onQuickAddProduct,
  onProceedToCheckout,
  onOpenWishlist,
}) => {
  const isUrdu = language === 'ur';
  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const totalCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const remainingForFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - subtotal
  );
  const freeDeliveryPct = Math.min(
    100,
    Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  return (
    <AnimatePresence>
      {isOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart"
          className="fixed inset-0 z-50 flex justify-end"
        >
          {/* Backdrop */}
          <motion.button
            type="button"
            aria-label="Close Cart"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          {/* Drawer Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
          >
        {/* Header */}
        <div className="px-5 py-4 bg-[#054223] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#f6c431]" />
            <div>
              <h2 className="text-base font-extrabold leading-tight">
                {isUrdu ? 'آپ کا منی کارٹ' : 'Mini Cart'} ({totalCount})
              </h2>
              <p className="text-[11px] text-white/80">
                {isUrdu
                  ? 'خالص یونانی دوائیں — فوری چیک آؤٹ'
                  : 'Pure Unani remedies — Instant checkout'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Mini Cart"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {items.length > 0 ? (
          <div className="px-5 py-2.5 bg-[#f2faf5] border-b border-[#dce8e0] shrink-0">
            <p className="text-[11px] font-bold text-[#054223] mb-1.5">
              {remainingForFreeDelivery === 0
                ? isUrdu
                  ? 'مبارک ہو! مفت ڈلیوری ان لاک ہو گئی ہے'
                  : 'Congratulations! You unlocked Free Delivery'
                : isUrdu
                ? `مفت ڈلیوری کے لیے مزید Rs. ${remainingForFreeDelivery.toLocaleString()} کی خریداری کریں`
                : `Add Rs. ${remainingForFreeDelivery.toLocaleString()} more for Free Delivery`}
            </p>
            <div className="w-full h-1.5 rounded-full bg-[#d4e8da] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${freeDeliveryPct}%` }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="h-full bg-[#054223]"
              />
            </div>
          </div>
        ) : null}

        {/* Abandoned Cart Recovery Banner */}
        {items.length === 0 && abandonedCount > 0 && onRestoreAbandoned ? (
          <div className="mx-4 mt-3 rounded-xl border border-[#e6cf8b] bg-[#fef9e7] p-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-start gap-2 min-w-0">
              <RotateCcw className="w-4 h-4 text-[#996b00] shrink-0 mt-0.5" />
              <div className="text-[11px] text-[#5c4100]">
                <p className="font-extrabold">
                  {isUrdu ? 'چھوڑا گیا کارٹ واپس لائیں' : 'Restore Abandoned Cart'}
                </p>
                <p>
                  {abandonedCount} item{abandonedCount === 1 ? '' : 's'} saved from your last visit.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onRestoreAbandoned}
                className="px-2.5 py-1.5 rounded-lg bg-[#054223] text-white text-[11px] font-bold hover:bg-[#032e18]"
              >
                Restore
              </button>
              {onDismissAbandoned ? (
                <button
                  type="button"
                  onClick={onDismissAbandoned}
                  aria-label="Dismiss recovery"
                  className="p-1 text-[#707971] hover:text-[#101f16]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-5">
          {/* Active Cart Items */}
          {items.length === 0 ? (
            <div className="py-8 px-4 rounded-2xl border border-dashed border-[#cbd5ce] bg-[#f8faf8] text-center flex flex-col items-center gap-2.5">
              <ShoppingCart className="w-8 h-8 text-[#054223]/60" />
              <p className="text-sm font-extrabold text-[#101f16]">
                {isUrdu ? 'آپ کا کارٹ خالی ہے' : 'Your cart is empty'}
              </p>
              <p className="text-xs text-[#55665c]">
                {isUrdu
                  ? 'خالص یونانی دوائیں شامل کریں یا اپنی وِش لسٹ دیکھیں۔'
                  : 'Add herbal remedies or pick from your wishlist & saved items.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWishlist();
                }}
                className="mt-1 px-4 py-2 rounded-lg bg-[#eef6f1] hover:bg-[#dceee3] text-[#054223] text-xs font-bold transition-colors"
              >
                {isUrdu ? 'وِش لسٹ کھولیں' : 'View Wishlist'}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((item) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  key={item.id}
                  className="flex gap-3 p-2.5 rounded-xl border border-[#e3ece5] hover:border-[#b7d6c1] bg-white transition-colors"
                >
                  <div className="w-16 h-16 rounded-lg bg-[#f4faf6] border border-[#edf2ee] overflow-hidden shrink-0 flex items-center justify-center p-1">
                    {item.image ? (
                      <ResilientImage
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-contain"
                        fallbackLabel={item.title}
                      />
                    ) : (
                      <ShoppingBag className="w-5 h-5 text-[#054223]/40" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#101f16] line-clamp-2 leading-snug">
                          {item.title}
                        </p>
                        {item.packSize ? (
                          <p className="text-[11px] text-[#707971]">
                            {item.packSize}
                          </p>
                        ) : null}
                      </div>
                      <span className="text-xs font-extrabold text-[#054223] tabular-nums shrink-0">
                        Rs. {(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {/* Quantity Controls */}
                      <div className="inline-flex items-center rounded-lg border border-[#cbd5ce] bg-[#f8faf8]">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.title}`}
                          className="w-7 h-6 flex items-center justify-center text-[#054223] hover:bg-[#e8f4ec] rounded-l-lg"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-extrabold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          aria-label={`Increase quantity of ${item.title}`}
                          className="w-7 h-6 flex items-center justify-center text-[#054223] hover:bg-[#e8f4ec] rounded-r-lg"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Save for Later & Remove */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSaveForLater(item.id)}
                          title="Save for later"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold text-[#054223] bg-[#eef6f1] hover:bg-[#dceee3]"
                        >
                          <Bookmark className="w-3 h-3" />
                          <span>{isUrdu ? 'بعد کے لیے' : 'Save'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.title}`}
                          title="Remove"
                          className="p-1 rounded-md text-[#ba1a1a] hover:bg-[#fff2f2]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Save for Later Section */}
          {savedForLater.length > 0 ? (
            <div className="flex flex-col gap-2.5 pt-3 border-t border-[#e4f0e8]">
              <h3 className="text-xs font-extrabold text-[#101f16] flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-[#054223]" />
                <span>
                  {isUrdu ? 'بعد کے لیے محفوظ' : 'Saved for Later'} (
                  {savedForLater.length})
                </span>
              </h3>
              <div className="flex flex-col gap-2">
                {savedForLater.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-[#f8faf8] border border-[#e3ece5]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-white border border-[#edf2ee] overflow-hidden shrink-0 p-0.5">
                        {item.image ? (
                          <ResilientImage
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-contain"
                            fallbackLabel={item.title}
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#101f16] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] font-extrabold text-[#054223] tabular-nums">
                          Rs. {item.price.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveSavedToCart(item.id)}
                        className="px-2 py-1 rounded-md bg-[#054223] text-white text-[10px] font-bold hover:bg-[#032e18]"
                      >
                        {isUrdu ? 'کارٹ میں' : 'Move'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveSavedItem(item.id)}
                        aria-label="Remove saved item"
                        className="p-1 text-[#ba1a1a] hover:bg-[#fff2f2] rounded-md"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Recently Viewed Inside Mini Cart */}
          {recentlyViewed.length > 0 ? (
            <div className="flex flex-col gap-2 pt-3 border-t border-[#e4f0e8]">
              <h3 className="text-xs font-extrabold text-[#101f16] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#054223]" />
                <span>
                  {isUrdu ? 'حال ہی میں دیکھی گئی' : 'Recently Viewed'}
                </span>
              </h3>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {recentlyViewed.slice(0, 5).map((prod) => (
                  <div
                    key={prod.id}
                    className="w-28 shrink-0 rounded-xl border border-[#e3ece5] bg-white p-2 flex flex-col gap-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProduct(prod.id);
                      }}
                      className="w-full h-14 rounded-lg bg-[#f8faf8] flex items-center justify-center p-1"
                    >
                      <ResilientImage
                        src={prod.image}
                        alt={prod.imageAlt}
                        className="w-full h-full object-contain"
                        fallbackLabel={prod.title}
                      />
                    </button>
                    <p className="text-[10px] font-bold text-[#101f16] truncate">
                      {prod.title}
                    </p>
                    <button
                      type="button"
                      onClick={() => onQuickAddProduct(prod)}
                      className="w-full py-1 rounded-md bg-[#eef6f1] hover:bg-[#dceee3] text-[#054223] text-[10px] font-extrabold"
                    >
                      + Rs. {prod.price.toLocaleString()}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Checkout Bar */}
        {items.length > 0 ? (
          <div className="px-5 py-4 border-t border-[#e3ece5] bg-[#fafcfa] flex flex-col gap-3 shrink-0">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-[#404942]">
                {isUrdu ? 'کل رقم (سب ٹوٹل)' : 'Subtotal'}
              </span>
              <span className="text-lg font-extrabold text-[#054223] tabular-nums">
                Rs. {subtotal.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
              className="km-btn-shine group w-full py-3 rounded-xl bg-[#054223] hover:bg-[#032e18] active:scale-[0.98] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition-all"
            >
              <span>
                {isUrdu ? 'چیک آؤٹ پر جائیں' : 'Proceed to Checkout'}
              </span>
              <ArrowRight className="w-4 h-4 text-[#f6c431] transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
};
