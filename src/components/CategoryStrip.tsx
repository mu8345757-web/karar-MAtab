import React from 'react';
import { motion } from 'motion/react';
import { HEALTH_CATEGORIES } from '../data/catalog';
import { CategoryFilter } from '../types';

interface CategoryStripProps {
  language?: 'en' | 'ur';
  activeCategory: CategoryFilter;
  onSelectCategory: (cat: CategoryFilter) => void;
}

const CAT_UR_TITLES: Record<string, string> = {
  gut: 'معدہ اور ہاضمہ',
  joint: 'جوڑوں اور درد کا علاج',
  vitality: 'طاقت اور توانائی',
  immunity: 'قوتِ مدافعت',
  'raw-herbs': 'خالص جڑی بوٹیاں',
  oils: 'ہربل روغن اور تیل',
};

const CategoryIconSvg: React.FC<{ id: string }> = ({ id }) => {
  switch (id) {
    case 'gut':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 text-[#054223]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 8v6c0 3-4 4-4 9 0 6 5 11 11 11 5 0 9-4 9-9 0-6-4-9-8-10-3-.8-4-3-4-7" />
          <path d="M17 25c-3 2-5 6-4 11 1 3 4 5 7 4" />
        </svg>
      );
    case 'joint':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 text-[#054223]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 8l2 12a4 4 0 0 1-1 3l-3 4 3 13" />
          <path d="M28 8l-2 12a4 4 0 0 0 1 3l3 4-3 13" />
          <circle cx="23.5" cy="23.5" r="3" />
          <path d="M13 20l-3-2M12 25l-4 0M34 20l3-2M35 25l4 0" />
        </svg>
      );
    case 'vitality':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 text-[#054223]" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="21" cy="27" r="9.5" />
          <path d="M28 20l9-9M29 11h8v8" />
        </svg>
      );
    case 'immunity':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 text-[#054223]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 7l13 5v11c0 9-5.5 15.5-13 18-7.5-2.5-13-9-13-18V12l13-5z" />
          <path d="M24 16v14M17 23h14" />
        </svg>
      );
    case 'raw-herbs':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 text-[#6b7f2a]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 33c4-7 9-11 14-11s10 4 14 11H10z" fill="#c7b857" stroke="#6b7f2a" />
          <path d="M24 22c0-7 5-12 11-12-1 6-5 11-11 12z" fill="#8fa844" stroke="#054223" />
          <path d="M24 22c-2-6-7-10-12-9 2 5 6 9 12 9z" fill="#a2bc52" stroke="#054223" />
        </svg>
      );
    case 'oils':
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 text-[#054223]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 8h6v5l4 4v19a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3V17l4-4V8z" />
          <path d="M21 13h6" />
          <path d="M24 23c-2.5 3-3.5 4.8-3.5 6.5a3.5 3.5 0 0 0 7 0c0-1.7-1-3.5-3.5-6.5z" />
        </svg>
      );
  }
};

export const CategoryStrip: React.FC<CategoryStripProps> = ({
  language = 'en',
  activeCategory,
  onSelectCategory,
}) => {
  const isUrdu = language === 'ur';
  return (
    <section className="w-full bg-white py-7 sm:py-8 overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 flex flex-col items-center gap-6">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.35 }}
          className="text-xl sm:text-2xl font-extrabold text-[#101f16] text-center"
        >
          {isUrdu ? 'صحت کی قسم کے مطابق خریدیں' : 'Shop by Health Category'}
        </motion.h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5 w-full">
          {HEALTH_CATEGORIES.map((cat, idx) => {
            const isSelected = activeCategory === cat.filterCategory;
            return (
              <motion.button
                key={cat.id}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.32,
                  delay: idx * 0.05,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectCategory(cat.filterCategory)}
                className="group flex flex-col items-center gap-2.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#054223] rounded-xl p-1"
              >
                <div
                  className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 border ${
                    isSelected
                      ? 'bg-[#cde6d4] border-[#054223] scale-105 shadow-md'
                      : 'bg-[#e3f1e6] border-transparent group-hover:bg-[#d5ebda] group-hover:shadow-md group-hover:scale-105'
                  }`}
                >
                  <div className="transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    <CategoryIconSvg id={cat.id} />
                  </div>
                </div>
                <span className="text-xs sm:text-[13px] font-bold text-[#101f16] group-hover:text-[#054223] transition-colors">
                  {isUrdu ? CAT_UR_TITLES[cat.id] || cat.title : cat.title}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
