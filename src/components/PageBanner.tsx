import React from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';

interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface PageBannerProps {
  title: string;
  subtitle?: string;
  breadcrumbs: BreadcrumbItem[];
  onBackHome: () => void;
  backLabel?: string;
}

export const PageBanner: React.FC<PageBannerProps> = ({
  title,
  subtitle,
  breadcrumbs,
  onBackHome,
  backLabel = 'Back to Storefront',
}) => {
  return (
    <div className="bg-[#0b4a26] text-white py-7 sm:py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-2">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[#b1f1c3]"
        >
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-white font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431] rounded"
          >
            Home
          </button>
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb.label}>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                {crumb.onClick && !isLast ? (
                  <button
                    type="button"
                    onClick={crumb.onClick}
                    className="hover:text-white font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431] rounded"
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span
                    className={
                      isLast
                        ? 'text-[#f6c431] font-bold'
                        : 'text-[#d6ebd9] font-semibold'
                    }
                  >
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
          <div>
            <h1 className="font-display-serif text-2xl sm:text-4xl font-extrabold text-white leading-tight">
              {title}
            </h1>
            {subtitle ? (
              <p className="text-xs sm:text-sm text-[#d6ebd9] mt-1 max-w-2xl">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-bold w-fit shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c431]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
