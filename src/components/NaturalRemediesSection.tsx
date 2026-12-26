import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { HIKMAT_ARTICLES } from '../data/catalog';

interface NaturalRemediesSectionProps {
  language?: 'en' | 'ur';
  onOpenArticle: (articleId: string) => void;
  onOpenAllRemedies: () => void;
}

export const NaturalRemediesSection: React.FC<NaturalRemediesSectionProps> = ({
  language = 'en',
  onOpenArticle,
  onOpenAllRemedies,
}) => {
  const isUrdu = language === 'ur';

  return (
    <section className="w-full bg-[#ecfef0] py-7 sm:py-9 border-t border-[#d5e7d9] overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-5">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.35 }}
          className="flex flex-wrap items-end justify-between gap-3"
        >
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#054223]">
              {isUrdu ? 'قدرتی علاج اور حکمت' : 'Tibb-e-Unani Knowledge'}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#101f16]">
              {isUrdu ? 'قدرتی نسخے اور علاج گائیڈ' : 'Natural Remedies & Hikmat Guides'}
            </h2>
          </div>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={onOpenAllRemedies}
            className="km-btn-shine inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#f6c431]" />
            <span>{isUrdu ? 'تمام قدرتی نسخے پڑھیں' : 'View All Natural Remedies'}</span>
          </motion.button>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HIKMAT_ARTICLES.map((article, idx) => (
            <motion.button
              key={article.id}
              type="button"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.34, delay: idx * 0.08 }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onOpenArticle(article.id)}
              className="group text-left bg-white rounded-2xl border border-[#d5e7d9] hover:border-[#054223] p-5 flex flex-col justify-between gap-3 shadow-xs hover:shadow-lg transition-all"
            >
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-extrabold text-[#054223] uppercase tracking-wide">
                  {article.category} · {article.readTime}
                </span>
                <h3 className="text-sm sm:text-base font-extrabold text-[#101f16] leading-snug group-hover:text-[#054223] transition-colors">
                  {article.title}
                </h3>
                <p className="text-xs text-[#404942] line-clamp-3 leading-relaxed">
                  {article.excerpt}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#edf4ef] text-xs font-bold text-[#054223]">
                <span>{article.author}</span>
                <span className="inline-flex items-center gap-1">
                  <span>{isUrdu ? 'پڑھیں' : 'Read Remedy'}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
};
