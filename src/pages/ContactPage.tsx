import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { FormInput } from '../components/FormInput';
import { PageBanner } from '../components/PageBanner';
import {
  submitContactInquiryToSupabase,
  validateEmail,
  validatePhone,
} from '../services/api';
import { ContactInquiryPayload } from '../types';

interface ContactPageProps {
  userId?: string | null;
  onBackHome: () => void;
  onOpenConsult: () => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  userId,
  onBackHome,
  onOpenConsult,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('Remedy & Dosage Guidance');
  const [orderRef, setOrderRef] = useState('');
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validatedInquiry, setValidatedInquiry] =
    useState<ContactInquiryPayload | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const nameError = !fullName.trim() ? 'Full name is required.' : null;
  const emailError = validateEmail(email);
  const phoneError = validatePhone(phone);
  const messageError = !message.trim()
    ? 'Please enter your message or question.'
    : message.trim().length < 3
      ? 'Please enter at least 3 characters for your message.'
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      message: true,
    });
    setFormError(null);

    if (nameError || emailError || phoneError || messageError) {
      setFormError('Please fill out all required fields accurately.');
      return;
    }

    const payload: ContactInquiryPayload = {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      topic,
      orderRef: orderRef.trim() || undefined,
      message: message.trim(),
      preparedAt: new Date().toLocaleString(),
    };

    setIsSubmitting(true);
    try {
      const res = await submitContactInquiryToSupabase(payload, userId);
      if (res.error) {
        setFormError(res.error);
        return;
      }
      setValidatedInquiry(payload);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-[#f8faf8] flex-1">
      <PageBanner
        title="Contact Karar Matab"
        subtitle="Reach our Lahore Dawakhana clinic desk, herbal dosage advisors, or COD dispatch team"
        breadcrumbs={[{ label: 'Contact Us' }]}
        onBackHome={onBackHome}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Contact Cards */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-2xl bg-[#0b4a26] text-white p-6 flex flex-col gap-4">
              <h2 className="font-display-serif text-xl sm:text-2xl font-extrabold">
                Dawakhana &amp; Support Desk
              </h2>
              <p className="text-xs sm:text-sm text-[#d6ebd9] leading-relaxed">
                Have questions about a herbal formulation, Mizaj suitability, or Cash on Delivery dispatch? Connect with us directly below.
              </p>

              <div className="flex flex-col gap-3 pt-2 text-xs sm:text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#f6c431] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Lahore Main Dispensary</span>
                    <span className="text-[#d6ebd9] text-xs">
                      Main Hikmat Bazaar, Urdu Bazaar Road, Lahore
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#f6c431] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Helpline &amp; WhatsApp Desk</span>
                    <span className="text-[#d6ebd9] text-xs tabular-nums">
                      (042) 111-62822 · +92 300 111-62822
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#f6c431] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Email Support</span>
                    <span className="text-[#d6ebd9] text-xs">
                      care@kararmatab.com
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#f6c431] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Clinic &amp; Dispatch Hours</span>
                    <span className="text-[#d6ebd9] text-xs">
                      Monday – Saturday: 10:00 AM – 9:00 PM
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#f3edd6] border border-[#e5dcb8] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0b4a26]">
                <MessageCircle className="w-4 h-4" />
                <span>Need Personalized Mizaj Consultation?</span>
              </div>
              <p className="text-xs text-[#404942] leading-relaxed">
                Prefer speaking directly with a qualified Tabib before selecting your herbal remedy? Book a dedicated consultation session.
              </p>
              <button
                type="button"
                onClick={onOpenConsult}
                className="w-full py-2.5 rounded-lg bg-[#149e49] hover:bg-[#0f853c] text-white text-xs font-bold transition-colors"
              >
                Open Tabib &amp; WhatsApp Consultation
              </button>
            </div>
          </div>

          {/* Right: Validated Contact Form */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#dce6de] p-6 sm:p-8 shadow-xs flex flex-col gap-5">
            {validatedInquiry ? (
              <div className="rounded-xl border border-[#96d5a9] bg-[#f3f8f4] p-6 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#0b4a26] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#0b4a26]">
                      Inquiry Received
                    </h2>
                    <p className="text-xs sm:text-sm text-[#404942] mt-1">
                      Thank you, <strong>{validatedInquiry.fullName}</strong>. Your message regarding <strong>{validatedInquiry.topic}</strong> has been recorded for our Dawakhana desk.
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-lg border border-[#dce6de] p-4 text-xs flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#707971]">Email</span>
                    <span className="font-bold text-[#101f16]">
                      {validatedInquiry.email}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#707971]">Phone</span>
                    <span className="font-bold text-[#101f16] tabular-nums">
                      {validatedInquiry.phone}
                    </span>
                  </div>
                  {validatedInquiry.orderRef ? (
                    <div className="flex justify-between">
                      <span className="text-[#707971]">Order Reference</span>
                      <span className="font-bold text-[#101f16]">
                        {validatedInquiry.orderRef}
                      </span>
                    </div>
                  ) : null}
                  <div className="pt-2 border-t border-[#eff4f0]">
                    <span className="text-[#707971] block mb-1">Message</span>
                    <p className="text-[#101f16] leading-relaxed">
                      {validatedInquiry.message}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <a
                    href={`https://wa.me/9230062822?text=${encodeURIComponent(
                      `Assalam-o-Alaikum Karar Matab,\nName: ${validatedInquiry.fullName}\nPhone: ${validatedInquiry.phone}\nTopic: ${validatedInquiry.topic}${
                        validatedInquiry.orderRef
                          ? `\nOrder ID: ${validatedInquiry.orderRef}`
                          : ''
                      }\nMessage: ${validatedInquiry.message}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#149e49] hover:bg-[#11833c] text-white text-xs font-bold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Also Send on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setValidatedInquiry(null);
                      setMessage('');
                      setTouched({});
                    }}
                    className="w-fit px-5 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs font-bold"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101f16]">
                    Send Us a Message
                  </h2>
                  <p className="text-xs sm:text-sm text-[#404942] mt-1">
                    Fill out the form below for dosage inquiries, wholesale packs, or order support.
                  </p>
                </div>

                {formError ? (
                  <div
                    role="alert"
                    className="rounded-lg bg-[#fff2f2] border border-[#f5c2c2] px-3.5 py-2.5 text-xs font-semibold text-[#ba1a1a]"
                  >
                    {formError}
                  </div>
                ) : null}

                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      id="contact-name"
                      label="Full Name"
                      required
                      value={fullName}
                      onChange={setFullName}
                      onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
                      placeholder="Your full name"
                      error={touched.fullName ? nameError : null}
                    />
                    <FormInput
                      id="contact-email"
                      label="Email Address"
                      type="email"
                      required
                      value={email}
                      onChange={setEmail}
                      onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                      placeholder="name@example.com"
                      error={touched.email ? emailError : null}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormInput
                      id="contact-phone"
                      label="Mobile Phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={setPhone}
                      onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                      placeholder="0300-1234567"
                      error={touched.phone ? phoneError : null}
                    />

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="contact-topic"
                        className="text-xs font-bold text-[#101f16]"
                      >
                        Inquiry Topic
                      </label>
                      <select
                        id="contact-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5ce] bg-white text-sm text-[#101f16] focus:outline-none focus:border-[#0b4a26]"
                      >
                        <option>Remedy &amp; Dosage Guidance</option>
                        <option>Order &amp; COD Delivery Support</option>
                        <option>Bulk Saver &amp; Wholesale Inquiry</option>
                        <option>General Feedback</option>
                      </select>
                    </div>

                    <FormInput
                      id="contact-order-ref"
                      label="Order ID (Optional)"
                      value={orderRef}
                      onChange={setOrderRef}
                      placeholder="e.g. KM-4821"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="contact-message"
                      className="text-xs font-bold text-[#101f16] flex items-center gap-1"
                    >
                      <span>Your Message</span>
                      <span className="text-[#ba1a1a]" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, message: true }))}
                      placeholder="Share your question, product name, or delivery inquiry..."
                      aria-invalid={
                        touched.message && messageError ? 'true' : 'false'
                      }
                      className={`w-full px-3.5 py-2.5 rounded-lg bg-white text-sm text-[#101f16] placeholder:text-[#707971] border focus:outline-none ${
                        touched.message && messageError
                          ? 'border-[#ba1a1a] focus:border-[#ba1a1a]'
                          : 'border-[#cbd5ce] focus:border-[#0b4a26]'
                      }`}
                    />
                    {touched.message && messageError ? (
                      <p className="text-xs font-semibold text-[#ba1a1a]">
                        {messageError}
                      </p>
                    ) : null}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-fit px-6 py-3 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmitting ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
