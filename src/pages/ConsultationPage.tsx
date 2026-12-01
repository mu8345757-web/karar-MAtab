import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';

import { submitConsultationToSupabase } from '../services/api';

interface ConsultationPageProps {
  userId?: string | null;
  onBackHome: () => void;
}

export const ConsultationPage: React.FC<ConsultationPageProps> = ({
  userId,
  onBackHome,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [concern, setConcern] = useState('Digestion & Gut Care');
  const [preferredTime, setPreferredTime] = useState('Morning (10 AM – 1 PM)');
  const [notes, setNotes] = useState('');
  const [bookedRef, setBookedRef] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSubmitError(null);
    const ref = `KM-TABIB-${Math.floor(100 + Math.random() * 900)}`;
    setIsSubmitting(true);
    try {
      const res = await submitConsultationToSupabase(
        {
          bookingRef: ref,
          patientName: name,
          phone,
          concern,
          preferredTime,
          notes,
        },
        userId
      );
      if (res.error) {
        setSubmitError(res.error);
        return;
      }
      setBookedRef(ref);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-white">
      <div className="bg-[#0b4a26] text-white py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col gap-2">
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
            <span className="text-[#f6c431] font-bold">
              Remedy Consultation &amp; WhatsApp Order
            </span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
            <div>
              <h1 className="font-display-serif text-2xl sm:text-4xl font-extrabold text-white">
                Book Your Remedy Session
              </h1>
              <p className="text-sm text-[#d6ebd9] mt-1">
                Speak directly with certified Unani Tabibs or place an express WhatsApp remedy order.
              </p>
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

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Booking Form */}
        <div className="lg:col-span-7 rounded-2xl border border-[#dce6de] bg-white p-6 shadow-xs">
          {bookedRef ? (
            <div className="flex flex-col gap-4 py-4">
              <div className="bg-[#e3f1e6] border border-[#96d5a9] rounded-xl p-5 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#0b4a26] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-extrabold text-[#0b4a26]">
                    Consultation #{bookedRef} Confirmed
                  </h2>
                  <p className="text-sm text-[#404942] mt-1">
                    JazakAllah Khair, <strong>{name}</strong>. Our Hakeem desk will reach out on{' '}
                    <strong>{phone}</strong> during your{' '}
                    <strong>{preferredTime}</strong> slot regarding{' '}
                    <strong>{concern}</strong>.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={`https://wa.me/9230062822?text=${encodeURIComponent(
                    `Assalam-o-Alaikum Karar Matab, my Tabib consultation booking reference is ${bookedRef}.\nName: ${name}\nPhone: ${phone}\nConcern: ${concern}\nPreferred Time: ${preferredTime}${
                      notes.trim() ? `\nNotes: ${notes.trim()}` : ''
                    }`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#149e49] hover:bg-[#11833c] text-white text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setBookedRef(null);
                    setNotes('');
                  }}
                  className="px-4 py-2.5 rounded-md border border-[#0b4a26] text-[#0b4a26] text-xs font-bold"
                >
                  Book Another Session
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="px-5 py-2.5 rounded-md bg-[#0b4a26] text-white text-xs font-bold"
                >
                  Return to Storefront
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex items-center gap-2 text-[#0b4a26]">
                <Calendar className="w-5 h-5" />
                <h2 className="text-lg font-extrabold">
                  Schedule Free Tabib Assessment
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#101f16] mb-1">
                    Patient Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3 py-2.5 rounded-md border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#0b4a26]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#101f16] mb-1">
                    WhatsApp / Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full px-3 py-2.5 rounded-md border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#0b4a26]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#101f16] mb-1">
                    Health Category / Concern
                  </label>
                  <select
                    value={concern}
                    onChange={(e) => setConcern(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md border border-[#cbd5ce] text-sm bg-white focus:outline-none focus:border-[#0b4a26]"
                  >
                    <option>Digestion &amp; Gut Care</option>
                    <option>Joint &amp; Pain Relief (Dawaai Badi)</option>
                    <option>Men&apos;s Vitality &amp; Stamina</option>
                    <option>Immunity &amp; Respiratory Care</option>
                    <option>Cooling &amp; Liver Heat</option>
                    <option>Dental &amp; Gum Care (Jin Dantiyan)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#101f16] mb-1">
                    Preferred Callback Window
                  </label>
                  <select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md border border-[#cbd5ce] text-sm bg-white focus:outline-none focus:border-[#0b4a26]"
                  >
                    <option>Morning (10 AM – 1 PM)</option>
                    <option>Afternoon (2 PM – 5 PM)</option>
                    <option>Evening (6 PM – 9 PM)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#101f16] mb-1">
                  Symptoms or Order Request (Optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share symptoms, age, or names of herbal formulations you wish to order..."
                  className="w-full px-3 py-2.5 rounded-md border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#0b4a26]"
                />
              </div>

              {submitError ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#fff2f2] border border-[#f5c2c2] px-3.5 py-2 text-xs font-semibold text-[#ba1a1a]"
                >
                  {submitError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-md bg-[#0b4a26] hover:bg-[#08381c] disabled:opacity-60 text-white text-sm font-bold transition-colors"
              >
                {isSubmitting
                  ? 'Scheduling Consultation...'
                  : 'Confirm Free Consultation / WhatsApp Callback'}
              </button>
            </form>
          )}
        </div>

        {/* Right Clinic & WhatsApp Direct Info */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-2xl bg-[#f3edd6] border border-[#e5dcb8] p-6 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[#101f16]">
              <MessageCircle className="w-5 h-5 text-[#149e49]" />
              <h3 className="text-base font-extrabold">
                Express WhatsApp Ordering
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#404942] leading-relaxed">
              Need repeat prescription refills or help choosing between Majoon, Arqiyat, and Safoof? Message our Matab desk directly for same-day Lahore dispatch and nationwide COD.
            </p>
            <div className="text-xs font-bold text-[#0b4a26]">
              WhatsApp Desk: +92 300 111-MATAB (62822)
            </div>
          </div>

          <div className="rounded-2xl border border-[#dce6de] bg-[#f8faf8] p-6 flex flex-col gap-3 text-xs text-[#101f16]">
            <h3 className="text-sm font-extrabold text-[#0b4a26]">
              Karar Matab Dawakhana Clinic
            </h3>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#0b4a26] shrink-0" />
              <span>Main Hikmat Bazaar, Urdu Bazaar Road, Lahore</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#0b4a26] shrink-0" />
              <span>Helpline: (042) 111-MATAB</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0b4a26] shrink-0" />
              <span>Mon–Sat: 10:00 AM – 9:00 PM (Friday break 1:00–2:30 PM)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
