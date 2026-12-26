import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_SLIDES } from '../data/catalog';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  language?: 'en' | 'ur';
  onShopDeals: () => void;
  onBookConsult: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  language = 'en',
  onShopDeals,
  onBookConsult,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const activeSlide = HERO_SLIDES[currentSlide];
  const isUrdu = language === 'ur';

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative w-full bg-gradient-to-r from-[#054223] via-[#07502b] to-[#054223] text-white overflow-hidden"
    >
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-12 w-80 h-80 rounded-full bg-[#f6c431]/10 blur-3xl"
      />

      {/* Left Carousel Arrow */}
      <motion.button
        type="button"
        aria-label="Previous slide"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={() =>
          setCurrentSlide(
            (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
          )
        }
        className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3c13a]"
      >
        <ChevronLeft className="w-5 h-5" />
      </motion.button>

      {/* Right Carousel Arrow */}
      <motion.button
        type="button"
        aria-label="Next slide"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={() =>
          setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length)
        }
        className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3c13a]"
      >
        <ChevronRight className="w-5 h-5" />
      </motion.button>

      <div className="max-w-6xl mx-auto px-12 sm:px-14 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-5 lg:gap-6 min-h-[300px]">
        {/* Left: Brand Headline + Scalloped Discount Seal + Action Buttons */}
        <div className="lg:col-span-5 flex flex-col items-start gap-4 z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-start gap-4 w-full"
            >
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#f6c431]">
                {isUrdu
                  ? 'قرار مطب — خالص یونانی جڑی بوٹیوں کی دیکھ بھال'
                  : 'Karar Matab — Pure Unani Herbal Care'}
              </span>

              <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                <h1 className="font-display-serif text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white leading-[1.08] tracking-tight">
                  {isUrdu ? 'خالص حکمت،' : activeSlide.titleLine1}
                  <br />
                  {isUrdu ? 'مستند شفا' : activeSlide.titleLine2}
                </h1>

                {/* Scalloped Gold Discount Seal */}
                <motion.div
                  initial={{ scale: 0.8, rotate: -10 }}
                  animate={{ scale: 1, rotate: 0 }}
                  whileHover={{ scale: 1.07, rotate: 5 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                  className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center"
                >
                  <svg
                    viewBox="0 0 100 100"
                    className="absolute inset-0 w-full h-full text-[#f6c431] drop-shadow-md"
                    aria-hidden="true"
                  >
                    <path
                      fill="currentColor"
                      d="M50 3 L58 11 L69 6 L73 17 L85 16 L84 28 L95 31 L90 42 L99 50 L90 58 L95 69 L84 72 L85 84 L73 83 L69 94 L58 89 L50 97 L42 89 L31 94 L27 83 L15 84 L16 72 L5 69 L10 58 L1 50 L10 42 L5 31 L16 28 L15 16 L27 17 L31 6 L42 11 Z"
                    />
                  </svg>
                  <div className="relative z-10 flex flex-col items-center justify-center text-[#101f16] text-center leading-none">
                    <span className="text-[11px] font-bold">
                      {activeSlide.badgeTop}
                    </span>
                    <span className="text-xl sm:text-2xl font-extrabold tracking-tight my-0.5 tabular-nums">
                      {activeSlide.badgeValue}
                    </span>
                    <span className="text-[11px] font-bold">
                      {activeSlide.badgeBottom}
                    </span>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={onShopDeals}
              className="km-btn-shine px-4 sm:px-5 py-2.5 rounded-md bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs sm:text-sm font-extrabold transition-colors shadow-sm whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isUrdu ? 'ہربل دوائیں دیکھیں' : 'Shop Formulations'}
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={onBookConsult}
              className="px-4 sm:px-5 py-2.5 rounded-md bg-[#032e18] hover:bg-[#085c30] text-white border border-[#f6c431]/70 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
            >
              {isUrdu ? 'حکیم سے مشورہ' : 'Consult a Hakeem'}
            </motion.button>
            <PWAInstallButton language={language} variant="card" />
          </div>
        </div>

        {/* Right: Transparent Cutout Unani Apothecary Arrangement */}
        <div className="lg:col-span-7 flex items-center justify-center lg:justify-end">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, scale: 0.94, x: 18 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.96, x: -14 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-[540px] h-[215px] sm:h-[255px] flex items-end justify-center animate-km-float"
            >
              <ResilientImage
                src={activeSlide.image}
                alt={activeSlide.imageAlt}
                className="w-full h-full object-contain object-bottom drop-shadow-[0_14px_20px_rgba(0,0,0,0.45)]"
                fallbackLabel="Karar Matab Formulations"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Carousel Dots */}
      <div className="pb-3 flex items-center justify-center gap-1.5">
        {HERO_SLIDES.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Slide ${index + 1}`}
            onClick={() => setCurrentSlide(index)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === currentSlide ? 'w-5 bg-[#f6c431]' : 'w-1.5 bg-white/45 hover:bg-white/75'
            }`}
          />
        ))}
      </div>
    </section>
  );
};
