import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ProductImageRecord } from '../types';
import { ResilientImage } from './ResilientImage';

interface ProductImageGalleryProps {
  productId: string;
  productTitle: string;
  images: ProductImageRecord[];
  discountPercent?: number;
  isUpcoming?: boolean;
}

export const ProductImageGallery: React.FC<ProductImageGalleryProps> = ({
  productId,
  productTitle,
  images,
  discountPercent,
  isUpcoming,
}) => {
  const normalizedImages = useMemo(
    () => (images.length > 0 ? images.slice(0, 4) : []),
    [images]
  );

  const initialMainIndex = useMemo(() => {
    const idx = normalizedImages.findIndex((img) => img.isMain);
    return idx >= 0 ? idx : 0;
  }, [normalizedImages]);

  const [activeIndex, setActiveIndex] = useState(initialMainIndex);
  const [hoverZoomEnabled, setHoverZoomEnabled] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState<1 | 2 | 2.75>(1);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  useEffect(() => {
    setActiveIndex(initialMainIndex);
    setHoverZoomEnabled(false);
    setIsHovering(false);
    setLightboxOpen(false);
    setLightboxZoom(1);
  }, [productId, initialMainIndex]);

  const total = normalizedImages.length;
  const current = normalizedImages[activeIndex] ?? normalizedImages[0];

  const handlePrev = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const handleNext = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setLightboxZoom(1);
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, handlePrev, handleNext]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hoverZoomEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0]?.clientX ?? null;
    touchEndX.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const delta = touchStartX.current - touchEndX.current;
    if (Math.abs(delta) >= 40) {
      if (delta > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  if (!current) return null;

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Main Product Image Stage */}
      <div
        className={`relative w-full aspect-square rounded-2xl overflow-hidden border border-[#dce6de] bg-white flex items-center justify-center p-4 sm:p-6 select-none touch-pan-y ${
          hoverZoomEnabled ? 'cursor-zoom-out' : 'cursor-zoom-in'
        }`}
        onMouseEnter={() => {
          if (hoverZoomEnabled) setIsHovering(true);
        }}
        onMouseLeave={() => setIsHovering(false)}
        onMouseMove={handleMouseMove}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={() => {
          setLightboxZoom(1);
          setLightboxOpen(true);
        }}
        role="button"
        tabIndex={0}
        aria-label={`Open zoom view for ${current.altText || productTitle}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setLightboxZoom(1);
            setLightboxOpen(true);
          } else if (e.key === 'ArrowLeft') {
            handlePrev();
          } else if (e.key === 'ArrowRight') {
            handleNext();
          }
        }}
      >
        {/* Top-Left Promo / Upcoming Badge */}
        {discountPercent ? (
          <span className="absolute top-3.5 left-3.5 z-10 bg-[#e12729] text-white text-xs font-extrabold px-2.5 py-1 rounded tabular-nums shadow-xs">
            {discountPercent}% OFF
          </span>
        ) : null}
        {isUpcoming ? (
          <span className="absolute top-3.5 left-3.5 z-10 bg-[#f6c431] text-[#101f16] text-xs font-extrabold px-2.5 py-1 rounded shadow-xs">
            Coming Soon
          </span>
        ) : null}

        {/* Top-Right Zoom Controls */}
        <div
          className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              setHoverZoomEnabled((prev) => !prev);
              setIsHovering(true);
            }}
            aria-label={hoverZoomEnabled ? 'Disable hover zoom' : 'Enable hover zoom'}
            title={hoverZoomEnabled ? 'Disable hover zoom' : 'Hover zoom lens'}
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border shadow-xs transition-colors ${
              hoverZoomEnabled
                ? 'bg-[#0b4a26] text-white border-[#0b4a26]'
                : 'bg-white/95 text-[#101f16] border-[#dce6de] hover:border-[#0b4a26]'
            }`}
          >
            {hoverZoomEnabled ? (
              <>
                <ZoomOut className="w-3.5 h-3.5" />
                <span>Zoom On</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Zoom</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setLightboxZoom(1);
              setLightboxOpen(true);
            }}
            aria-label="Open full-screen gallery lightbox"
            title="Expand full view"
            className="p-1.5 rounded-lg bg-white/95 text-[#101f16] border border-[#dce6de] hover:border-[#0b4a26] hover:text-[#0b4a26] shadow-xs transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Main Image (Consistent aspect-square + object-contain) */}
        <div className="w-full h-full flex items-center justify-center overflow-hidden">
          <ResilientImage
            src={current.imageUrl}
            alt={current.altText || productTitle}
            className="w-full h-full object-contain transition-transform duration-200 ease-out"
            style={
              hoverZoomEnabled && isHovering
                ? {
                    transform: 'scale(2)',
                    transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  }
                : undefined
            }
            fallbackLabel={productTitle}
          />
        </div>

        {/* Previous & Next Arrows */}
        {total > 1 ? (
          <div onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous product image"
              className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-[#0b4a26] text-[#0b4a26] hover:text-white border border-[#dce6de] shadow-sm flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next product image"
              className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-[#0b4a26] text-[#0b4a26] hover:text-white border border-[#dce6de] shadow-sm flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        ) : null}

        {/* Bottom Counter & Mobile Swipe Indicator */}
        {total > 1 ? (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-[#101f16]/75 text-white text-[11px] font-bold px-3 py-1 rounded-full backdrop-blur-xs tabular-nums">
            <span>
              {activeIndex + 1} / {total}
            </span>
          </div>
        ) : null}
      </div>

      {/* 3–4 Thumbnails Below Main Image */}
      <div
        className={`grid gap-2.5 sm:gap-3 ${
          normalizedImages.length <= 3 ? 'grid-cols-3' : 'grid-cols-4'
        }`}
      >
        {normalizedImages.map((img, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={`${img.imageUrl}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View image ${idx + 1}: ${img.altText || productTitle}`}
              aria-current={isSelected ? 'true' : 'false'}
              className={`relative aspect-square rounded-xl overflow-hidden bg-white p-1.5 sm:p-2 flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4a26] ${
                isSelected
                  ? 'border-2 border-[#0b4a26] ring-2 ring-[#f6c431] shadow-sm'
                  : 'border border-[#dce6de] opacity-80 hover:opacity-100 hover:border-[#0b4a26]/60'
              }`}
            >
              <ResilientImage
                src={img.imageUrl}
                alt={img.altText || `${productTitle} thumbnail ${idx + 1}`}
                className="w-full h-full object-contain"
                fallbackLabel={productTitle}
              />
            </button>
          );
        })}
      </div>

      {/* Fullscreen Zoom & Swipe Lightbox Modal */}
      {lightboxOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${productTitle} image zoom gallery`}
          className="fixed inset-0 z-50 bg-[#0b1710]/90 backdrop-blur-xs flex flex-col justify-between p-4 sm:p-6"
          onClick={() => {
            setLightboxOpen(false);
            setLightboxZoom(1);
          }}
        >
          {/* Top Bar */}
          <div
            className="flex items-center justify-between gap-3 text-white max-w-5xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-extrabold truncate">
                {productTitle}
              </p>
              <p className="text-xs text-[#d6ebd9] truncate">
                {current.altText || `Image ${activeIndex + 1} of ${total}`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setLightboxZoom((z) => (z === 1 ? 2 : z === 2 ? 2.75 : 1))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f6c431] text-[#101f16] text-xs font-extrabold hover:bg-[#ffdb66]"
              >
                {lightboxZoom === 1 ? (
                  <>
                    <ZoomIn className="w-4 h-4" />
                    <span>Zoom 2×</span>
                  </>
                ) : (
                  <>
                    <ZoomOut className="w-4 h-4" />
                    <span>{lightboxZoom}× (Reset)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setLightboxZoom(1);
                }}
                aria-label="Close zoom modal"
                className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Center Zoomed Image */}
          <div
            className="relative flex-1 max-w-5xl w-full mx-auto my-3 flex items-center justify-center overflow-auto rounded-2xl bg-white p-4 sm:p-8"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <ResilientImage
              src={current.imageUrl}
              alt={current.altText || productTitle}
              onClick={() =>
                setLightboxZoom((z) => (z === 1 ? 2 : 1))
              }
              className={`max-h-[65vh] w-full object-contain transition-transform duration-200 ${
                lightboxZoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
              style={{ transform: `scale(${lightboxZoom})` }}
              fallbackLabel={productTitle}
            />

            {total > 1 ? (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous image in lightbox"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0b4a26] hover:bg-[#08381c] text-white shadow-md flex items-center justify-center"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next image in lightbox"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0b4a26] hover:bg-[#08381c] text-white shadow-md flex items-center justify-center"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            ) : null}
          </div>

          {/* Bottom Modal Thumbnails */}
          {total > 1 ? (
            <div
              className="flex items-center justify-center gap-2.5 max-w-md mx-auto w-full"
              onClick={(e) => e.stopPropagation()}
            >
              {normalizedImages.map((img, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={`modal-thumb-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Select image ${idx + 1}`}
                    className={`w-16 h-16 rounded-xl bg-white p-1 overflow-hidden transition-all ${
                      isSelected
                        ? 'border-2 border-[#0b4a26] ring-2 ring-[#f6c431]'
                        : 'opacity-70 hover:opacity-100 border border-white/40'
                    }`}
                  >
                    <ResilientImage
                      src={img.imageUrl}
                      alt={img.altText || productTitle}
                      className="w-full h-full object-contain"
                      fallbackLabel={productTitle}
                    />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
