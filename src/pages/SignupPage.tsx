import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Heart,
  Leaf,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { LOGO_URL } from '../data/catalog';
import { ResilientImage } from '../components/ResilientImage';
import { FormInput } from '../components/FormInput';
import {
  signUpWithSupabase,
  validateEmail,
  validatePasswordStrength,
  validatePhone,
} from '../services/api';

interface SignupPageProps {
  pendingCheckout?: boolean;
  onBackHome: () => void;
  onGoToLogin: () => void;
  onGoToPolicies: () => void;
  onGoToAccount: () => void;
  onGoToCheckout?: () => void;
  onSignupValidated: (data: {
    fullName: string;
    email: string;
    phone: string;
    userId: string | null;
    hasSession: boolean;
  }) => void;
}

export const SignupPage: React.FC<SignupPageProps> = ({
  pendingCheckout = false,
  onBackHome,
  onGoToLogin,
  onGoToPolicies,
  onGoToAccount,
  onGoToCheckout,
  onSignupValidated,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validatedSummary, setValidatedSummary] = useState<{
    fullName: string;
    email: string;
    needsEmailConfirmation: boolean;
  } | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const nameError = !fullName.trim()
    ? 'Full name is required.'
    : fullName.trim().length < 3
      ? 'Please enter at least 3 characters.'
      : null;
  const emailError = validateEmail(email);
  const phoneError = validatePhone(phone);
  const passwordInfo = validatePasswordStrength(password);
  const confirmError = !confirmPassword
    ? 'Please confirm your password.'
    : confirmPassword !== password
      ? 'Passwords do not match.'
      : null;
  const termsError = !acceptedTerms
    ? 'Please accept the Quality & Privacy Policies to continue.'
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true,
      terms: true,
    });
    setFormError(null);

    if (
      nameError ||
      emailError ||
      phoneError ||
      passwordInfo.error ||
      confirmError ||
      termsError
    ) {
      setFormError('Please review the highlighted fields to complete registration.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await signUpWithSupabase({
        fullName,
        email,
        phone,
        password,
      });

      if (res.error) {
        setFormError(res.error);
        return;
      }

      const hasSession = Boolean(res.userId && !res.needsEmailConfirmation);

      onSignupValidated({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        userId: res.userId,
        hasSession,
      });

      setValidatedSummary({
        fullName: fullName.trim(),
        email: email.trim(),
        needsEmailConfirmation: res.needsEmailConfirmation,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const strengthColor =
    passwordInfo.score >= 3
      ? 'bg-[#149e49]'
      : passwordInfo.score === 2
        ? 'bg-[#f6c431]'
        : 'bg-[#ba1a1a]';

  return (
    <div className="w-full min-h-[calc(100vh-120px)] bg-[#05381d] py-8 sm:py-14 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-5xl rounded-[28px] sm:rounded-[36px] overflow-hidden shadow-2xl border border-white/10 grid grid-cols-1 lg:grid-cols-12 bg-[#063f21]">
        {/* Left Side: Dark Botanical Member Portal Hero */}
        <div
          className="lg:col-span-5 relative p-7 sm:p-10 flex flex-col justify-between gap-8 text-white bg-cover bg-center overflow-hidden"
          style={{
            backgroundImage: `linear-gradient(to bottom, rgba(5, 56, 29, 0.92), rgba(3, 38, 20, 0.96)), url('https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1200&q=80')`,
          }}
        >
          <div className="relative z-10 flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center p-1.5 shadow-md shrink-0">
                <ResilientImage
                  src={LOGO_URL}
                  alt="Karar Matab Logo"
                  className="w-full h-full object-contain"
                  fallbackLabel="KM"
                />
              </div>
              <div className="leading-tight">
                <span className="font-extrabold text-base text-white tracking-wide block">
                  Karar Matab
                </span>
                <span className="text-[11px] font-semibold text-[#a8d3b8] block">
                  Pure Unani Herbal Care
                </span>
              </div>
            </div>

            <div className="w-fit">
              <span className="px-3 py-1 rounded-full border border-[#f6c431]/60 bg-[#032915]/60 text-[#f6c431] text-[10px] font-extrabold tracking-widest uppercase">
                MEMBER REGISTRATION
              </span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
                Join <span className="text-[#f6c431]">Karar Matab</span> Today
              </h1>
              <p className="text-xs sm:text-sm text-[#d0ead6] leading-relaxed mt-2.5">
                Create your customer profile for streamlined Cash on Delivery orders, saved addresses, and Tabib consultation history.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <div className="bg-black/35 backdrop-blur-md border border-white/10 rounded-xl p-3 flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#b4861c]/30 border border-[#f6c431]/40 flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4 text-[#f6c431]" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block">
                    Fast COD Delivery
                  </span>
                  <span className="text-[11px] text-[#b8dbbf] block truncate">
                    Save delivery addresses across Pakistan
                  </span>
                </div>
              </div>

              <div className="bg-black/35 backdrop-blur-md border border-white/10 rounded-xl p-3 flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#b4861c]/30 border border-[#f6c431]/40 flex items-center justify-center shrink-0">
                  <Heart className="w-4 h-4 text-[#f6c431] fill-[#f6c431]" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block">
                    Wishlist Sync
                  </span>
                  <span className="text-[11px] text-[#b8dbbf] block truncate">
                    Save favorite remedies and custom baskets
                  </span>
                </div>
              </div>

              <div className="bg-black/35 backdrop-blur-md border border-white/10 rounded-xl p-3 flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#b4861c]/30 border border-[#f6c431]/40 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-[#f6c431]" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block">
                    Private &amp; Confidential
                  </span>
                  <span className="text-[11px] text-[#b8dbbf] block truncate">
                    Strict privacy for all patient records
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 text-[11px] text-white/50 pt-2 border-t border-white/10">
            © 2026 Karar Matab. All rights reserved.
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 flex flex-col justify-center gap-5">
          {/* Tab Switcher: Login | Sign Up */}
          <div className="bg-[#f1f5f2] p-1 rounded-xl flex items-center gap-1 max-w-sm mx-auto w-full mb-1">
            <button
              type="button"
              onClick={onGoToLogin}
              className="flex-1 py-2 text-xs font-bold rounded-lg text-[#505a52] hover:text-[#054223] transition-colors"
            >
              Login
            </button>
            <button
              type="button"
              className="flex-1 py-2 text-xs font-extrabold rounded-lg bg-[#054223] text-white shadow-xs transition-colors"
            >
              Sign Up
            </button>
          </div>
            {validatedSummary ? (
              <div className="rounded-xl border border-[#96d5a9] bg-[#f3f8f4] p-6 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#054223] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#054223]">
                      {validatedSummary.needsEmailConfirmation
                        ? 'Check Your Email to Confirm Your Account'
                        : 'Customer Account Created'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#404942] mt-1">
                      {validatedSummary.needsEmailConfirmation ? (
                        <>
                          We sent a verification link to{' '}
                          <strong>{validatedSummary.email}</strong>. Click the
                          link in your inbox and then sign in.
                        </>
                      ) : (
                        <>
                          Welcome to Karar Matab,{' '}
                          <strong>{validatedSummary.fullName}</strong> (
                          {validatedSummary.email}). Your customer profile is
                          ready.
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  {!validatedSummary.needsEmailConfirmation && onGoToCheckout ? (
                    <button
                      type="button"
                      onClick={onGoToCheckout}
                      className="px-5 py-2.5 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
                    >
                      <span>Continue to Checkout</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : null}
                  {!validatedSummary.needsEmailConfirmation ? (
                    <button
                      type="button"
                      onClick={onGoToAccount}
                      className="px-5 py-2.5 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
                    >
                      <span>View Customer Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={onGoToLogin}
                    className={`px-4 py-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                      validatedSummary.needsEmailConfirmation
                        ? 'bg-[#054223] hover:bg-[#032e18] text-white'
                        : 'border border-[#cbd5ce] text-[#101f16] hover:bg-white'
                    }`}
                  >
                    <span>
                      {validatedSummary.needsEmailConfirmation
                        ? 'Continue to Sign In After Verification'
                        : 'Go to Sign In'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {pendingCheckout ? (
                  <div className="rounded-xl bg-[#f3edd6] border border-[#e5dcb8] px-4 py-3 text-xs font-semibold text-[#101f16]">
                    Create your customer account first to complete your purchase. Once registered, you will proceed directly to Checkout.
                  </div>
                ) : null}
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101f16]">
                    Register Your Account
                  </h2>
                  <p className="text-xs sm:text-sm text-[#404942] mt-1">
                    All fields marked with * are required.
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
                  <FormInput
                    id="signup-name"
                    label="Full Name"
                    required
                    value={fullName}
                    onChange={setFullName}
                    onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
                    placeholder="Muhammad Usman"
                    autoComplete="name"
                    error={touched.fullName ? nameError : null}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      id="signup-email"
                      label="Email Address"
                      type="email"
                      required
                      value={email}
                      onChange={setEmail}
                      onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                      placeholder="name@example.com"
                      autoComplete="email"
                      error={touched.email ? emailError : null}
                    />
                    <FormInput
                      id="signup-phone"
                      label="Mobile Number"
                      type="tel"
                      required
                      value={phone}
                      onChange={setPhone}
                      onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                      placeholder="0300-1234567"
                      autoComplete="tel"
                      error={touched.phone ? phoneError : null}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <FormInput
                      id="signup-password"
                      label="Create Password"
                      type="password"
                      required
                      value={password}
                      onChange={setPassword}
                      onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                      placeholder="Minimum 8 characters"
                      autoComplete="new-password"
                      error={touched.password ? passwordInfo.error : null}
                    />

                    {password.length > 0 ? (
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#404942] flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-[#054223]" />
                            Password Strength
                          </span>
                          <span className="font-bold text-[#101f16]">
                            {passwordInfo.label}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 h-1.5">
                          {[1, 2, 3, 4].map((step) => (
                            <div
                              key={step}
                              className={`rounded-full transition-colors ${
                                passwordInfo.score >= step
                                  ? strengthColor
                                  : 'bg-[#e3ece5]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <FormInput
                    id="signup-confirm-password"
                    label="Confirm Password"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    onBlur={() =>
                      setTouched((t) => ({ ...t, confirmPassword: true }))
                    }
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    error={touched.confirmPassword ? confirmError : null}
                  />

                  <div className="flex flex-col gap-1">
                    <label className="inline-flex items-start gap-2.5 text-xs text-[#404942] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => {
                          setAcceptedTerms(e.target.checked);
                          setTouched((t) => ({ ...t, terms: true }));
                        }}
                        className="mt-0.5 rounded border-[#cbd5ce] text-[#054223] focus:ring-[#054223]"
                      />
                      <span>
                        I agree to Karar Matab&apos;s{' '}
                        <button
                          type="button"
                          onClick={onGoToPolicies}
                          className="font-bold text-[#054223] hover:underline"
                        >
                          Quality, Privacy &amp; Return Policies
                        </button>
                        .
                      </span>
                    </label>
                    {touched.terms && termsError ? (
                      <p className="text-xs font-semibold text-[#ba1a1a]">
                        {termsError}
                      </p>
                    ) : null}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 px-5 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] disabled:opacity-60 text-[#101f16] text-sm font-extrabold transition-colors shadow-xs"
                  >
                    {isSubmitting ? 'Creating Account...' : 'Create Account'}
                  </button>
                </form>

                <div className="pt-4 border-t border-[#e3ece5] flex flex-col items-center gap-3 text-xs text-[#404942]">
                  <div className="flex flex-wrap items-center justify-between w-full gap-2">
                    <span>Already registered with Karar Matab?</span>
                    <button
                      type="button"
                      onClick={onGoToLogin}
                      className="font-extrabold text-[#054223] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Sign In Here</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="text-xs font-bold text-[#054223] hover:underline flex items-center justify-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Website Store</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
  );
};
