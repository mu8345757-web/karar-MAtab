import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  Leaf,
  Lock,
  Mail,
  Package,
  ShieldCheck,
  ShoppingBag,
  Volume2,
} from 'lucide-react';
import { LOGO_URL } from '../data/catalog';
import { ResilientImage } from '../components/ResilientImage';
import {
  resendConfirmationEmailWithSupabase,
  sendPasswordResetWithSupabase,
  signInWithSupabase,
  validateEmail,
} from '../services/api';

interface LoginPageProps {
  pendingCheckout?: boolean;
  onBackHome: () => void;
  onGoToSignup: () => void;
  onGoToAccount: () => void;
  onGoToCheckout?: () => void;
  onAuthValidated: (data: { email: string; userId: string | null }) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  pendingCheckout = false,
  onBackHome,
  onGoToSignup,
  onGoToAccount,
  onGoToCheckout,
  onAuthValidated,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submittedError, setSubmittedError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validatedPreview, setValidatedPreview] = useState<{ email: string } | null>(null);

  const [showForgotBox, setShowForgotBox] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetValidated, setResetValidated] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [isResendingConfirm, setIsResendingConfirm] = useState(false);
  const [confirmResentMsg, setConfirmResentMsg] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSpeakWelcome = () => {
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(
          'Welcome to Karar Matab login. Please enter your email and password.'
        );
        utterance.rate = 0.95;
        window.speechSynthesis.speak(utterance);
      }
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedError(null);

    const emailErr = validateEmail(email);
    if (emailErr) {
      setSubmittedError(emailErr);
      return;
    }
    if (!password) {
      setSubmittedError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signInWithSupabase(email, password);
      if (result.error) {
        if (
          result.error.toLowerCase().includes('incorrect email or password') &&
          password.length < 8
        ) {
          setSubmittedError(
            'Incorrect email or password (note: account passwords are at least 8 characters). If you have not created an account on this store yet, click Sign Up below, or click Reset Password.'
          );
        } else {
          setSubmittedError(result.error);
        }
        return;
      }
      try {
        sessionStorage.removeItem('karar_last_auth_email');
      } catch {
        // ignore
      }
      onAuthValidated({ email: result.email, userId: result.userId });
      if (result.mode === 'supabase') {
        if (pendingCheckout && onGoToCheckout) {
          onGoToCheckout();
        } else {
          onGoToAccount();
        }
        return;
      }
      setValidatedPreview({ email: result.email });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    const err = validateEmail(email);
    if (err) {
      setSubmittedError(err);
      return;
    }
    setIsResendingConfirm(true);
    setConfirmResentMsg(null);
    try {
      const res = await resendConfirmationEmailWithSupabase(email);
      if (res.error) {
        setSubmittedError(res.error);
        return;
      }
      setConfirmResentMsg(
        `Confirmation email resent to ${email.trim().toLowerCase()}. Please check your Inbox and Spam folder.`
      );
    } finally {
      setIsResendingConfirm(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateEmail(resetEmail);
    setResetError(err);
    if (err) return;

    setIsSendingReset(true);
    try {
      const res = await sendPasswordResetWithSupabase(resetEmail);
      if (res.error) {
        setResetError(res.error);
        return;
      }
      setResetValidated(true);
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-120px)] bg-[#05381d] py-8 sm:py-14 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-5xl rounded-[28px] sm:rounded-[36px] overflow-hidden shadow-2xl border border-white/10 grid grid-cols-1 lg:grid-cols-12 bg-[#063f21]">
        {/* Left Side: Dark Botanical Member Portal Hero */}
        <div
          className="lg:col-span-6 relative p-7 sm:p-10 flex flex-col justify-between gap-8 text-white bg-cover bg-center overflow-hidden"
          style={{
            backgroundImage: `linear-gradient(to bottom, rgba(5, 56, 29, 0.92), rgba(3, 38, 20, 0.96)), url('https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1200&q=80')`,
          }}
        >
          {/* Subtle Apothecary Overlay Details */}
          <div className="absolute inset-0 bg-radial from-transparent via-[#05381d]/40 to-[#022111]/80 pointer-events-none" />

          <div className="relative z-10 flex flex-col gap-6">
            {/* Top Brand Tag */}
            <div className="flex items-center gap-3">
              <ResilientImage
                src={LOGO_URL}
                alt="Karar Matab Logo"
                className="w-10 h-10 object-contain shrink-0 bg-transparent"
                fallbackLabel="KM"
              />
              <div className="leading-tight">
                <span className="font-extrabold text-base text-white tracking-wide block">
                  Karar Matab
                </span>
                <span className="text-[11px] font-semibold text-[#a8d3b8] block">
                  Pure Unani Herbal Care
                </span>
              </div>
            </div>

            {/* Pill Badge */}
            <div className="w-fit">
              <span className="px-3 py-1 rounded-full border border-[#f6c431]/60 bg-[#032915]/60 text-[#f6c431] text-[10px] font-extrabold tracking-widest uppercase">
                MEMBER PORTAL
              </span>
            </div>

            {/* Headline */}
            <div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-snug">
                Welcome to{' '}
                <span className="text-[#f6c431]">Karar Matab</span> Account
              </h1>
              <p className="text-xs sm:text-sm text-[#d0ead6] leading-relaxed mt-2.5 max-w-md">
                Sign in or register to manage your Unani herbal orders, track Cash on
                Delivery parcels, and save favorite remedies.
              </p>
            </div>

            {/* 4 Feature Cards */}
            <div className="flex flex-col gap-2.5 pt-2">
              <div className="bg-black/35 backdrop-blur-md border border-white/10 rounded-xl p-3 flex items-center gap-3.5 transition-transform hover:translate-x-1">
                <div className="w-9 h-9 rounded-lg bg-[#b4861c]/30 border border-[#f6c431]/40 flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4 text-[#f6c431]" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block">
                    Live Parcel Tracking
                  </span>
                  <span className="text-[11px] text-[#b8dbbf] block truncate">
                    Track Cash on Delivery orders from dispatch to doorstep
                  </span>
                </div>
              </div>

              <div className="bg-black/35 backdrop-blur-md border border-white/10 rounded-xl p-3 flex items-center gap-3.5 transition-transform hover:translate-x-1">
                <div className="w-9 h-9 rounded-lg bg-[#b4861c]/30 border border-[#f6c431]/40 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4 text-[#f6c431]" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block">
                    Fast Express Checkout
                  </span>
                  <span className="text-[11px] text-[#b8dbbf] block truncate">
                    Save shipping addresses and reorder your herbal care
                  </span>
                </div>
              </div>

              <div className="bg-black/35 backdrop-blur-md border border-white/10 rounded-xl p-3 flex items-center gap-3.5 transition-transform hover:translate-x-1">
                <div className="w-9 h-9 rounded-lg bg-[#b4861c]/30 border border-[#f6c431]/40 flex items-center justify-center shrink-0">
                  <Heart className="w-4 h-4 text-[#f6c431] fill-[#f6c431]" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block">
                    Saved Herbal Wishlist
                  </span>
                  <span className="text-[11px] text-[#b8dbbf] block truncate">
                    Keep favorite remedies, oils &amp; custom baskets synced
                  </span>
                </div>
              </div>

              <div className="bg-black/35 backdrop-blur-md border border-white/10 rounded-xl p-3 flex items-center gap-3.5 transition-transform hover:translate-x-1">
                <div className="w-9 h-9 rounded-lg bg-[#b4861c]/30 border border-[#f6c431]/40 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-[#f6c431]" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block">
                    Trusted Unani Support
                  </span>
                  <span className="text-[11px] text-[#b8dbbf] block truncate">
                    Direct guidance from Karar Matab Hikmat specialists
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 text-[11px] text-white/50 pt-2 border-t border-white/10">
            © 2026 Karar Matab. All rights reserved.
          </div>
        </div>

        {/* Right Side: Clean White Customer Login Form */}
        <div className="lg:col-span-6 bg-white p-7 sm:p-10 flex flex-col justify-center">
          {validatedPreview ? (
            <div className="rounded-2xl border border-[#96d5a9] bg-[#f3f8f4] p-6 flex flex-col gap-4 text-center items-center">
              <CheckCircle2 className="w-12 h-12 text-[#054223]" />
              <div>
                <h2 className="text-lg font-extrabold text-[#054223]">
                  Signed In as {validatedPreview.email}
                </h2>
                <p className="text-xs text-[#505a52] mt-1">
                  Your credentials have been authenticated. Proceed to your member account.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToAccount}
                className="w-full py-3 rounded-xl bg-[#054223] hover:bg-[#032e18] text-white text-xs font-extrabold flex items-center justify-center gap-2"
              >
                <span>Open My Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4 max-w-sm mx-auto w-full">
              {/* Logo & Header */}
              <div className="text-center flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-[#f0f9f2] border border-[#c5e6ce] p-2 flex items-center justify-center shadow-xs mb-2">
                  <Leaf className="w-6 h-6 text-[#054223]" />
                </div>
                <span className="text-xl font-extrabold text-[#054223] tracking-tight">
                  Karar Matab
                </span>
                <span className="text-[9px] font-extrabold text-[#d97706] tracking-[0.2em] uppercase mt-0.5">
                  PURE UNANI HERBAL CARE
                </span>
                <h2 className="text-lg font-extrabold text-[#101f16] mt-3">
                  Customer Login
                </h2>
                <span className="text-xs text-[#707971]">
                  Sign in to access your account
                </span>
              </div>

              {/* Audio Prompt Announcement Box */}
              <div
                onClick={handleSpeakWelcome}
                className="cursor-pointer bg-[#e6f8ea] border border-[#a6e5b5] hover:border-[#054223] rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#054223] font-medium transition-colors"
                title="Click to listen"
              >
                <Volume2 className="w-4 h-4 text-[#054223] shrink-0" />
                <span className="leading-snug text-[11px] sm:text-xs">
                  “Welcome to Karar Matab login. Please enter your email and password.”
                </span>
              </div>

              {/* Tab Switcher: Login | Sign Up */}
              <div className="bg-[#f1f5f2] p-1 rounded-xl flex items-center gap-1">
                <button
                  type="button"
                  className="flex-1 py-2 text-xs font-extrabold rounded-lg bg-[#054223] text-white shadow-xs transition-colors"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={onGoToSignup}
                  className="flex-1 py-2 text-xs font-bold rounded-lg text-[#505a52] hover:text-[#054223] transition-colors"
                >
                  Sign Up
                </button>
              </div>

              {submittedError ? (
                <div
                  role="alert"
                  className="rounded-xl bg-[#fff2f2] border border-[#f5c2c2] px-3.5 py-2.5 text-xs font-semibold text-[#ba1a1a] flex flex-col gap-2"
                >
                  <span>{submittedError}</span>
                  {submittedError.toLowerCase().includes('confirm') ? (
                    <button
                      type="button"
                      disabled={isResendingConfirm}
                      onClick={() => void handleResendConfirmation()}
                      className="self-start px-3 py-1.5 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-[11px] font-extrabold disabled:opacity-60"
                    >
                      {isResendingConfirm
                        ? 'Sending...'
                        : 'Resend Confirmation Email'}
                    </button>
                  ) : submittedError.toLowerCase().includes('incorrect email or password') ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            if (email.trim()) {
                              sessionStorage.setItem(
                                'karar_last_auth_email',
                                email.trim()
                              );
                            }
                          } catch {
                            // ignore
                          }
                          onGoToSignup();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#054223] hover:bg-[#032e18] text-white text-[11px] font-extrabold"
                      >
                        Create Account (Sign Up)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (email.trim()) {
                            setResetEmail(email.trim());
                          }
                          setShowForgotBox(true);
                          setResetValidated(false);
                          setResetError(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-[11px] font-extrabold"
                      >
                        Reset Password
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {confirmResentMsg ? (
                <div
                  role="status"
                  className="rounded-xl bg-[#e6f8ea] border border-[#a6e5b5] px-3.5 py-2.5 text-xs font-semibold text-[#054223]"
                >
                  {confirmResentMsg}
                </div>
              ) : null}

              {/* Login Form */}
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
                {/* Email Input */}
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-[#707971] absolute left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (submittedError) setSubmittedError(null);
                    }}
                    placeholder="Email Address"
                    aria-label="Email Address"
                    autoComplete="email"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#cbd5ce] text-xs text-[#101f16] placeholder:text-[#707971] focus:outline-none focus:border-[#054223] focus:ring-1 focus:ring-[#054223] bg-white transition-all"
                  />
                </div>

                {/* Password Input */}
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-[#707971] absolute left-3.5 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (submittedError) setSubmittedError(null);
                    }}
                    placeholder="Password"
                    aria-label="Password"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#cbd5ce] text-xs text-[#101f16] placeholder:text-[#707971] focus:outline-none focus:border-[#054223] focus:ring-1 focus:ring-[#054223] bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 text-[#707971] hover:text-[#054223]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Forgot Password Link */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const nextOpen = !showForgotBox;
                      setShowForgotBox(nextOpen);
                      if (nextOpen && !resetEmail.trim() && email.trim()) {
                        setResetEmail(email.trim());
                      }
                      setResetValidated(false);
                      setResetError(null);
                    }}
                    className="text-xs font-bold text-[#054223] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Sign In CTA */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-xl bg-[#054223] hover:bg-[#032e18] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold transition-all shadow-md flex items-center justify-center gap-2 mt-1"
                >
                  <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Password Recovery Box if toggled */}
              {showForgotBox ? (
                <div className="rounded-xl border border-[#e5dcb8] bg-[#fbf8ed] p-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#101f16]">
                    <KeyRound className="w-4 h-4 text-[#054223]" />
                    <span>Password Recovery</span>
                  </div>
                  {resetValidated ? (
                    <p className="text-xs font-semibold text-[#054223]">
                      Recovery link dispatched to <strong>{resetEmail}</strong>.
                    </p>
                  ) : (
                    <form onSubmit={handleResetSubmit} className="flex gap-2">
                      <input
                        type="email"
                        value={resetEmail}
                        onChange={(e) => {
                          setResetEmail(e.target.value);
                          setResetError(null);
                        }}
                        placeholder="Your registered email"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#cbd5ce] text-xs bg-white focus:outline-none focus:border-[#054223]"
                      />
                      <button
                        type="submit"
                        disabled={isSendingReset}
                        className="px-3 py-1.5 bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs font-extrabold rounded-lg shrink-0"
                      >
                        {isSendingReset ? '...' : 'Send'}
                      </button>
                    </form>
                  )}
                  {resetError ? (
                    <p className="text-[11px] font-semibold text-[#ba1a1a]">
                      {resetError}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* OR Divider */}
              <div className="flex items-center gap-3 my-1">
                <div className="flex-1 h-[1px] bg-[#e3ece5]" />
                <span className="text-[11px] font-semibold text-[#707971] uppercase tracking-wider">
                  OR
                </span>
                <div className="flex-1 h-[1px] bg-[#e3ece5]" />
              </div>

              {/* Back to Website Store */}
              <button
                type="button"
                onClick={onBackHome}
                className="text-xs font-bold text-[#054223] hover:underline flex items-center justify-center gap-1.5 mx-auto"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Website Store</span>
              </button>

              {/* Security Footer */}
              <div className="pt-3 border-t border-[#edf2ee] flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#505a52]">
                <ShieldCheck className="w-4 h-4 text-[#054223]" />
                <span>256-bit Secure Customer Account</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
