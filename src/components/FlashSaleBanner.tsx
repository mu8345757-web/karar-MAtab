import React, { useEffect, useState } from 'react';
import { ArrowRight, Zap } from 'lucide-react';

interface FlashSaleBannerProps {
  language?: 'en' | 'ur';
  onGrabDeals: () => void;
}

const INITIAL_SECONDS =
  1 * 24 * 3600 + 11 * 3600 + 52 * 60 + 35;

export const FlashSaleBanner: React.FC<FlashSaleBannerProps> = ({
  language = 'en',
  onGrabDeals,
}) => {
  const [remainingSeconds, setRemainingSeconds] = useState(INITIAL_SECONDS);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 1 ? prev - 1 : INITIAL_SECONDS));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const days = Math.floor(remainingSeconds / 86400);
  const hours = Math.floor((remainingSeconds % 86400) / 3600);
  const mins = Math.floor((remainingSeconds % 3600) / 60);
  const secs = remainingSeconds % 60;

  const pad = (val: number) => String(val).padStart(2, '0');
  const isUrdu = language === 'ur';

  const units = isUrdu
    ? [
        { value: pad(days), label: 'دن' },
        { value: pad(hours), label: 'گھنٹے' },
        { value: pad(mins), label: 'منٹ' },
        { value: pad(secs), label: 'سیکنڈ' },
      ]
    : [
        { value: pad(days), label: 'Days' },
        { value: pad(hours), label: 'Hrs' },
        { value: pad(mins), label: 'Mins' },
        { value: pad(secs), label: 'Secs' },
      ];

  return (
    <section
      aria-label="Flash herbal sale countdown"
      className="w-full bg-[#0b4a26] border-y border-[#1b693c] text-white"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3.5 flex flex-col md:flex-row items-center justify-between gap-3.5">
        {/* Left: Flash Deals Pill + Tagline */}
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 text-center md:text-left"
        >
          <span className="inline-flex items-center gap-1.5 bg-[#f6c431] text-[#101f16] text-[11px] sm:text-xs font-extrabold px-3 py-1 rounded-full shadow-xs whitespace-nowrap shrink-0">
            <Zap className="w-3.5 h-3.5 fill-[#101f16]" />
            <span>{isUrdu ? 'فلیش ڈیلز' : 'Flash Deals'}</span>
          </span>
          <p className="text-xs sm:text-sm font-bold text-[#f3faf5]">
            {isUrdu
              ? 'محدود ہربل بچت — روپے 2,000 سے زائد پر مفت کیش آن ڈیلیوری'
              : 'Limited Herbal Savings — Free COD over Rs. 2,000'}
          </p>
        </div>

        {/* Right: Countdown Timer Boxes + Grab Deals Button */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            {units.map((unit) => (
              <div
                key={unit.label}
                className="min-w-[44px] sm:min-w-[48px] px-2 py-1 rounded-lg bg-[#073a1d] border border-[#f6c431]/35 flex flex-col items-center justify-center leading-tight"
              >
                <span className="text-sm sm:text-base font-extrabold text-white tabular-nums">
                  {unit.value}
                </span>
                <span className="text-[9px] sm:text-[10px] font-semibold text-[#cde6d4]">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onGrabDeals}
            className="px-4 py-2.5 rounded-md bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs sm:text-sm font-extrabold transition-colors shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span>{isUrdu ? 'ڈیلز حاصل کریں' : 'Grab Deals'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );
};
