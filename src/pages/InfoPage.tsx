import React, { useEffect } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  ChevronRight,
  Clock,
  HelpCircle,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { InfoTopic } from '../types';

interface InfoPageProps {
  topic: InfoTopic;
  onBackHome: () => void;
  onOpenConsult: () => void;
}

const INFO_CONTENT: Record<
  InfoTopic,
  {
    title: string;
    subtitle: string;
    paragraphs: string[];
    highlights: string[];
  }
> = {
  about: {
    title: 'About Karar Matab Dawakhana',
    subtitle: 'Pure Hikmat, Proven Relief — authentic Tibb-e-Unani care',
    paragraphs: [
      'Karar Matab is dedicated to preserving classical Tibb-e-Unani medicine using genuine farm-sourced herbs, slow-simmered Majoon confections, copper-alembic Arqiyat, and cold-pressed Roghaniyat.',
      'Every formulation is prepared under qualified Tabibs and verified to be 100% free from synthetic steroids, artificial stimulants, or heavy-metal adulterants.',
    ],
    highlights: [
      '360+ classical Unani formulations compounded in small batches',
      'Certified Tabibs available 6 days a week for Mizaj guidance',
      'Food-grade airtight pouches and UV-protected amber glass jars',
    ],
  },
  contact: {
    title: 'Contact Karar Matab',
    subtitle: 'Clinic desk, herbal dispensary, and nationwide dispatch support',
    paragraphs: [
      'Reach our patient support desk for dosage guidance, prescription refills, or Cash on Delivery tracking anywhere across Pakistan.',
      'Walk-in consultations and pulse assessments (Nabz) are available at our Lahore Dawakhana Monday through Saturday.',
    ],
    highlights: [
      'Helpline: (042) 111-MATAB (62822)',
      'WhatsApp Desk: +92 300 111-62822',
      'Address: Main Hikmat Bazaar, Urdu Bazaar Road, Lahore',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Confidentiality of your health consultations, orders, and personal details',
    paragraphs: [
      'At Karar Matab — Pure Unani Herbal Care, your consultation notes, Mizaj records, phone number, and delivery addresses are treated with strict clinical confidentiality.',
      'We never sell, rent, or share customer phone numbers, emails, or health concerns with third-party marketers. Information is used exclusively to dispatch orders, send WhatsApp tracking updates, and assist with Tabib follow-ups.',
    ],
    highlights: [
      'Confidential health consultation records & Mizaj history',
      'Secure handling of JazzCash, Easypaisa, COD & Bank Transfer confirmations',
      'Zero spam — direct clinic support via WhatsApp or email only on request',
    ],
  },
  returns: {
    title: 'Return & Replacement Policy',
    subtitle: '7-day unopened return, damaged bottle replacement, and refund assurance',
    paragraphs: [
      'Every jar, bottle, and airtight pouch is cushioned in protective sleeves before leaving our Lahore dispensary. If an item arrives damaged, leaked, or dispatched in error, notify us on WhatsApp within 48 hours of delivery with a parcel photo for a free replacement.',
      'Unopened, factory-sealed products in original packaging may also be returned or exchanged within 7 days of delivery.',
    ],
    highlights: [
      'Free immediate replacement for transit damage or wrong item',
      '7-day return & exchange window on unopened sealed packs',
      'Fast refund via JazzCash, Easypaisa, or Bank Transfer within 3 working days',
    ],
  },
  policies: {
    title: 'Our Quality, Privacy & Return Policies',
    subtitle: 'Transparent herbal standards and patient confidentiality',
    paragraphs: [
      'All patient consultation details, symptoms, and prescription refill histories remain strictly confidential within Karar Matab.',
      'Unopened jars, bottles, and sealed herbal pouches may be returned or exchanged within 7 days of delivery if damaged in transit or dispatched in error.',
    ],
    highlights: [
      '100% Herbal Guarantee — Zero synthetic steroids or hidden chemicals',
      '7-day unopened return & replacement assurance',
      'Cash on Delivery, JazzCash, Easypaisa, and Direct Bank Transfer supported',
    ],
  },
  faqs: {
    title: 'Frequently Asked Questions',
    subtitle: 'Helpful answers on Unani dosage, Mizaj, and ordering',
    paragraphs: [
      'Can multiple herbal remedies be taken together? Yes — our custom 3-item baskets are designed to complement one another, though we recommend spacing Arqiyat and Majoon by 20–30 minutes or booking a free Tabib session.',
      'How long does delivery take? Lahore orders typically arrive within 24 hours; major cities across Pakistan receive Cash on Delivery parcels within 2–4 working days.',
    ],
    highlights: [
      'Free Nationwide Delivery on all orders over Rs. 2,000',
      'Available on Android & iOS via Add to Home Screen app install',
      'Use coupon codes like HIKMAT10 at checkout for savings',
    ],
  },
  shipping: {
    title: 'Shipping & Delivery Policy',
    subtitle: 'Reliable nationwide Cash on Delivery across Pakistan',
    paragraphs: [
      'Orders exceeding Rs. 2,000 qualify automatically for complimentary nationwide shipping. Orders below Rs. 2,000 carry a flat Rs. 200 courier fee.',
      'Every glass bottle and herbal jar is cushioned in protective corrugated sleeves to prevent transit breakage.',
    ],
    highlights: [
      'Free delivery above Rs. 2,000 nationwide',
      'Same-day dispatch on orders confirmed before 3:00 PM',
      'Cash on Delivery, JazzCash, Easypaisa, and Bank Transfer accepted',
    ],
  },
};

export const InfoPage: React.FC<InfoPageProps> = ({
  topic,
  onBackHome,
  onOpenConsult,
}) => {
  const data = INFO_CONTENT[topic];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [topic]);

  return (
    <div className="w-full bg-white">
      <div className="bg-[#054223] text-white py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 flex flex-col gap-2">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-[#b1f1c3]"
          >
            <button
              type="button"
              onClick={onBackHome}
              className="hover:text-white font-semibold"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#f6c431] font-bold">{data.title}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
            <div>
              <h1 className="font-display-serif text-2xl sm:text-4xl font-extrabold text-white">
                {data.title}
              </h1>
              <p className="text-sm text-[#d6ebd9] mt-1">{data.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-bold w-fit"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 flex flex-col gap-4">
          {data.paragraphs.map((p) => (
            <p
              key={p}
              className="text-sm sm:text-base text-[#404942] leading-relaxed"
            >
              {p}
            </p>
          ))}

          <div className="bg-[#f3f8f4] border border-[#dce6de] rounded-2xl p-5 flex flex-col gap-3 mt-2">
            <h2 className="text-sm font-extrabold text-[#054223] flex items-center gap-2">
              {topic === 'faqs' ? (
                <HelpCircle className="w-4 h-4" />
              ) : topic === 'shipping' ? (
                <Truck className="w-4 h-4" />
              ) : topic === 'returns' ? (
                <RotateCcw className="w-4 h-4" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>Key Highlights</span>
            </h2>
            <ul className="flex flex-col gap-2 text-xs sm:text-sm text-[#101f16]">
              {data.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <BadgeCheck className="w-4 h-4 text-[#054223] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="rounded-2xl bg-[#f3edd6] border border-[#e5dcb8] p-5 flex flex-col gap-3 text-xs text-[#101f16]">
            <h3 className="text-sm font-extrabold text-[#054223]">
              Matab Support Desk
            </h3>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#054223] shrink-0" />
              <span>Main Hikmat Bazaar, Lahore</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#054223] shrink-0" />
              <span>(042) 111-MATAB · +92 300 111-62822</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#054223] shrink-0" />
              <span>Mon–Sat: 10:00 AM – 9:00 PM</span>
            </div>
            <button
              type="button"
              onClick={onOpenConsult}
              className="mt-2 w-full py-2.5 rounded-md bg-[#054223] hover:bg-[#032e18] text-white text-xs font-bold"
            >
              Book Free Hakeem Consultation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
