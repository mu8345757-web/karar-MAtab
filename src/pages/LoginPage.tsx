import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { FormInput } from '../components/FormInput';
import { PageBanner } from '../components/PageBanner';
import {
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
  const [rememberMe, setRememberMe] = useState(true);
  const [touched, setTouched] = useState<{
    email?: boolean;
    password?: boolean;
  }>({});
  const [submittedError, setSubmittedError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validatedPreview, setValidatedPreview] = useState<{
    email: string;
  } | null>(null);

  const [showForgotBox, setShowForgotBox] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetValidated, setResetValidated] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const emailError = validateEmail(email);
  const passwordError = !password
    ? 'Password is required.'
    : password.length < 6
      ? 'Password must be at least 6 characters.'
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setSubmittedError(null);

    if (emailError || passwordError) {
      setSubmittedError('Please correct the highlighted fields before continuing.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signInWithSupabase(email, password);
      if (result.error) {
        setSubmittedError(result.error);
        return;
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
    <div className="w-full bg-[#f8faf8] flex-1">
      <PageBanner
        title="Customer Sign In"
        subtitle="Access your Karar Matab herbal orders, saved addresses, and personal Mizaj profile"
        breadcrumbs={[{ label: 'Sign In' }]}
        onBackHome={onBackHome}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Heritage Panel */}
          <div className="lg:col-span-5 rounded-2xl bg-[#0b4a26] text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <span className="text-xs font-extrabold text-[#f6c431] uppercase tracking-wider">
                Karar Matab Dawakhana
              </span>
              <h2 className="font-display-serif text-2xl sm:text-3xl font-extrabold leading-tight">
                Welcome Back to Pure Tibb-e-Unani Care
              </h2>
              <p className="text-xs sm:text-sm text-[#d6ebd9] leading-relaxed">
                Sign in to review your current orders, refill monthly herbal formulations, and manage Cash on Delivery addresses.
              </p>
            </div>

            <div className="flex flex-col gap-3.5 pt-4 border-t border-white/15 text-xs text-[#d6ebd9]">
              <div className="flex items-center gap-2.5">
                <BadgeCheck className="w-4 h-4 text-[#f6c431] shrink-0" />
                <span>Saved preferred Mizaj &amp; dosage guidance</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-[#f6c431] shrink-0" />
                <span>Faster Cash on Delivery checkout across Pakistan</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#f6c431] shrink-0" />
                <span>Private &amp; confidential patient records</span>
              </div>
            </div>
          </div>

          {/* Right Sign In Form */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#dce6de] p-6 sm:p-8 shadow-xs flex flex-col justify-center gap-6">
            {validatedPreview ? (
              <div className="rounded-xl border border-[#96d5a9] bg-[#f3f8f4] p-6 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#0b4a26] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#0b4a26]">
                      Signed In as {validatedPreview.email}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#404942] mt-1">
                      Your credentials have been accepted. Continue to your Customer Account to manage saved addresses and orders.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={onGoToAccount}
                    className="px-5 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
                  >
                    <span>Open My Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setValidatedPreview(null)}
                    className="px-4 py-2.5 rounded-lg border border-[#cbd5ce] text-xs font-bold text-[#404942] hover:bg-white"
                  >
                    Edit Credentials
                  </button>
                </div>
              </div>
            ) : (
              <>
                {pendingCheckout ? (
                  <div className="rounded-xl bg-[#f3edd6] border border-[#e5dcb8] px-4 py-3 text-xs font-semibold text-[#101f16]">
                    Sign in to your account to complete your order in Checkout.
                  </div>
                ) : null}
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101f16]">
                    Sign In to Your Account
                  </h2>
                  <p className="text-xs sm:text-sm text-[#404942] mt-1">
                    Enter your registered email address and password below.
                  </p>
                </div>

                {submittedError ? (
                  <div
                    role="alert"
                    className="rounded-lg bg-[#fff2f2] border border-[#f5c2c2] px-3.5 py-2.5 text-xs font-semibold text-[#ba1a1a]"
                  >
                    {submittedError}
                  </div>
                ) : null}

                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                  <FormInput
                    id="login-email"
                    label="Email Address"
                    type="email"
                    required
                    value={email}
                    onChange={(val) => {
                      setEmail(val);
                      if (submittedError) setSubmittedError(null);
                    }}
                    onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                    placeholder="name@example.com"
                    autoComplete="email"
                    error={touched.email ? emailError : null}
                  />

                  <FormInput
                    id="login-password"
                    label="Password"
                    type="password"
                    required
                    value={password}
                    onChange={(val) => {
                      setPassword(val);
                      if (submittedError) setSubmittedError(null);
                    }}
                    onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    error={touched.password ? passwordError : null}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <label className="inline-flex items-center gap-2 text-[#404942] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-[#cbd5ce] text-[#0b4a26] focus:ring-[#0b4a26]"
                      />
                      <span>Keep me signed in on this device</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotBox((v) => !v);
                        setResetValidated(false);
                        setResetError(null);
                      }}
                      className="font-bold text-[#0b4a26] hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 px-5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] disabled:opacity-60 text-white text-sm font-extrabold transition-colors shadow-xs"
                  >
                    {isSubmitting ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>

                {showForgotBox ? (
                  <div className="rounded-xl border border-[#e5dcb8] bg-[#f3edd6]/60 p-4 flex flex-col gap-3">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#101f16]">
                      <KeyRound className="w-4 h-4 text-[#0b4a26]" />
                      <span>Password Recovery Request</span>
                    </div>
                    {resetValidated ? (
                      <p className="text-xs font-semibold text-[#0b4a26]">
                        Email validated for <strong>{resetEmail}</strong>. Connect your email reset endpoint in the backend phase to dispatch recovery links.
                      </p>
                    ) : (
                      <form onSubmit={handleResetSubmit} className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="email"
                          value={resetEmail}
                          onChange={(e) => {
                            setResetEmail(e.target.value);
                            setResetError(null);
                          }}
                          placeholder="Enter your account email"
                          aria-label="Recovery email address"
                          className="flex-1 px-3 py-2 rounded-md border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#0b4a26]"
                        />
                        <button
                          type="submit"
                          disabled={isSendingReset}
                          className="px-4 py-2 rounded-md bg-[#f6c431] hover:bg-[#ffdb66] disabled:opacity-60 text-[#101f16] text-xs font-extrabold whitespace-nowrap"
                        >
                          {isSendingReset ? 'Sending...' : 'Send Reset Link'}
                        </button>
                      </form>
                    )}
                    {resetError ? (
                      <p className="text-xs font-semibold text-[#ba1a1a]">
                        {resetError}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="pt-4 border-t border-[#e3ece5] flex flex-wrap items-center justify-between gap-2 text-xs text-[#404942]">
                  <span>New to Karar Matab Dawakhana?</span>
                  <button
                    type="button"
                    onClick={onGoToSignup}
                    className="font-extrabold text-[#0b4a26] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Create Customer Account</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
