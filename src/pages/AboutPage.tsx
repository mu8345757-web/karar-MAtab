import React, { useEffect } from 'react';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  FlaskConical,
  Leaf,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { PageBanner } from '../components/PageBanner';
import { ResilientImage } from '../components/ResilientImage';
import { HERO_SLIDES } from '../data/catalog';

interface AboutPageProps {
  onBackHome: () => void;
  onOpenConsult: () => void;
  onOpenContact: () => void;
}

const QUALITY_PILLARS = [
  {
    icon: <Leaf className="w-5 h-5 text-[#0b4a26]" />,
    title: 'Single-Origin Botanicals',
    text: 'Wild-harvested Kashmiri saffron, Yemeni Sidr honey, triple-sieved Ispaghol, and mountain Shilajit vetted before milling.',
  },
  {
    icon: <FlaskConical className="w-5 h-5 text-[#0b4a26]" />,
    title: 'Copper-Alembic Distillation',
    text: 'Traditional slow steam distillation preserves volatile floral essences in Arq-e-Gulab, Kasni, and Mako distillates.',
  },
  {
    icon: <ShieldCheck className="w-5 h-5 text-[#0b4a26]" />,
    title: 'Zero Synthetic Steroids',
    text: 'Every Majoon, Safoof, and Kushta is strictly free from synthetic painkillers, steroids, and heavy-metal adulterants.',
  },
  {
    icon: <Award className="w-5 h-5 text-[#0b4a26]" />,
    title: 'Hakeem-Supervised Batches',
    text: 'Prepared in measured small batches aligned with classical Qarabadeen texts under qualified Tibb-e-Unani practitioners.',
  },
];

const CRAFT_STEPS = [
  {
    step: '01. Botanical Grading',
    description:
      'Raw roots, seeds, and gums are cleaned, sun-dried under shade screens, and sorted by freshness and aroma.',
  },
  {
    step: '02. Slow Unani Compounding',
    description:
      'Decoctions are simmered gently in tinned copper vessels before blending with pure honey or cold-pressed oils.',
  },
  {
    step: '03. Airtight UV Packaging',
    description:
      'Sealed in amber apothecary jars and moisture-locked pouches to safeguard potency during nationwide transit.',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({
  onBackHome,
  onOpenConsult,
  onOpenContact,
}) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="w-full bg-white flex-1">
      <PageBanner
        title="About Karar Matab Dawakhana"
        subtitle="Preserving centuries of classical Tibb-e-Unani scholarship with pure small-batch herbal formulations"
        breadcrumbs={[{ label: 'About Us' }]}
        onBackHome={onBackHome}
      />

      {/* Heritage Story Split */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 flex flex-col gap-4">
            <span className="text-xs font-extrabold text-[#0b4a26] uppercase tracking-wider">
              Our Hikmat Heritage
            </span>
            <h2 className="font-display-serif text-2xl sm:text-3xl font-extrabold text-[#101f16] leading-tight">
              Honest Botanical Care Rooted in Temperament Balance (Mizaj)
            </h2>
            <p className="text-sm text-[#404942] leading-relaxed">
              Karar Matab was founded with one clear purpose: to bring authentic, unadulterated Tibb-e-Unani remedies from the classical Dawakhana into modern households across Pakistan. Unlike mass-market supplements, every formula in our dispensary honors traditional compounding ratios—giving your digestion, joints, immunity, and vitality steady, lasting support.
            </p>
            <p className="text-sm text-[#404942] leading-relaxed">
              Whether you need cooling morning Arqiyat for digestive heat (Safra), restorative Majoon during seasonal shifts, or pure triple-cleaned raw herbs, our resident Tabibs inspect each batch from raw root to sealed jar.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={onBackHome}
                className="px-5 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
              >
                <span>Explore Formulations</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenConsult}
                className="px-5 py-2.5 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
              >
                <Stethoscope className="w-4 h-4" />
                <span>Book Tabib Session</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-[#0b4a26] p-6 sm:p-8 flex flex-col items-center justify-center gap-4 shadow-md">
              <ResilientImage
                src={HERO_SLIDES[1].image}
                alt="Karar Matab classical Arqiyat bottles, brass mortar, and Majoon jars"
                className="w-full h-56 sm:h-64 object-contain"
                fallbackLabel="Karar Matab Dispensary"
              />
              <div className="w-full grid grid-cols-3 gap-2 pt-3 border-t border-white/15 text-center text-white">
                <div>
                  <span className="text-lg sm:text-xl font-extrabold text-[#f6c431] tabular-nums block">
                    360+
                  </span>
                  <span className="text-[11px] text-[#d6ebd9]">
                    Formulations
                  </span>
                </div>
                <div>
                  <span className="text-lg sm:text-xl font-extrabold text-[#f6c431] tabular-nums block">
                    100%
                  </span>
                  <span className="text-[11px] text-[#d6ebd9]">
                    Pure Herbs
                  </span>
                </div>
                <div>
                  <span className="text-lg sm:text-xl font-extrabold text-[#f6c431] tabular-nums block">
                    Rs. 2,000+
                  </span>
                  <span className="text-[11px] text-[#d6ebd9]">
                    Free Delivery
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Quality Pillars */}
      <section className="w-full bg-[#f3f8f4] py-10 sm:py-12 border-y border-[#dce6de]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display-serif text-2xl sm:text-3xl font-extrabold text-[#101f16]">
              Our Quality &amp; Purity Commitments
            </h2>
            <p className="text-xs sm:text-sm text-[#404942] mt-1">
              Every bottle and herbal pouch carries four non-negotiable Dawakhana standards.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {QUALITY_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="bg-white rounded-2xl border border-[#dce6de] p-5 flex flex-col gap-2.5 shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-[#e3f1e6] flex items-center justify-center">
                  {pillar.icon}
                </div>
                <h3 className="text-sm font-extrabold text-[#101f16]">
                  {pillar.title}
                </h3>
                <p className="text-xs text-[#404942] leading-relaxed">
                  {pillar.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three Craftsmanship Stages + CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-12 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display-serif text-2xl font-extrabold text-[#101f16]">
              From Herb Harvest to Your Doorstep
            </h2>
            <p className="text-xs sm:text-sm text-[#404942] mt-1">
              How every Karar Matab formulation is prepared and dispatched safely.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenContact}
            className="text-xs font-extrabold text-[#0b4a26] hover:underline inline-flex items-center gap-1 w-fit"
          >
            <span>Have questions? Contact Our Dawakhana</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CRAFT_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl bg-[#f3edd6]/65 border border-[#e5dcb8] p-5 flex flex-col gap-2"
            >
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0b4a26]">
                <BadgeCheck className="w-4 h-4 shrink-0" />
                <span>{item.step}</span>
              </div>
              <p className="text-xs sm:text-sm text-[#404942] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
