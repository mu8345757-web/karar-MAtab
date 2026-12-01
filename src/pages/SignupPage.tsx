import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { FormInput } from '../components/FormInput';
import { PageBanner } from '../components/PageBanner';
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
    <div className="w-full bg-[#f8faf8] flex-1">
      <PageBanner
        title="Create Customer Account"
        subtitle="Register with Karar Matab for streamlined COD orders, saved addresses, and refill alerts"
        breadcrumbs={[
          { label: 'Sign In', onClick: onGoToLogin },
          { label: 'Create Account' },
        ]}
        onBackHome={onBackHome}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Benefits */}
          <div className="lg:col-span-5 rounded-2xl bg-[#f3edd6] border border-[#e5dcb8] p-6 sm:p-8 flex flex-col gap-5">
            <span className="text-xs font-extrabold text-[#0b4a26] uppercase tracking-wider">
              Patient &amp; Member Benefits
            </span>
            <h2 className="font-display-serif text-2xl font-extrabold text-[#101f16] leading-tight">
              Your Family Herbal Wellness Profile
            </h2>
            <ul className="flex flex-col gap-3 text-xs sm:text-sm text-[#404942]">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#0b4a26] shrink-0 mt-0.5" />
                <span>Save multiple home or clinic delivery addresses across Pakistan</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#0b4a26] shrink-0 mt-0.5" />
                <span>Track your herbal orders and reprint itemized COD receipts</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#0b4a26] shrink-0 mt-0.5" />
                <span>Keep your Unani Mizaj notes handy for Tabib consultations</span>
              </li>
            </ul>
            <div className="rounded-xl bg-white border border-[#e5dcb8] p-4 flex items-start gap-2.5 text-xs text-[#404942]">
              <ShieldCheck className="w-4 h-4 text-[#0b4a26] shrink-0 mt-0.5" />
              <span>
                Strict patient confidentiality — zero spam or third-party data sharing.
              </span>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#dce6de] p-6 sm:p-8 shadow-xs flex flex-col gap-5">
            {validatedSummary ? (
              <div className="rounded-xl border border-[#96d5a9] bg-[#f3f8f4] p-6 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#0b4a26] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#0b4a26]">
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
                      className="px-5 py-2.5 rounded-lg bg-[#0b4a26] hover:bg-[#08381c] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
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
                        ? 'bg-[#0b4a26] hover:bg-[#08381c] text-white'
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
                            <Sparkles className="w-3 h-3 text-[#0b4a26]" />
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
                        className="mt-0.5 rounded border-[#cbd5ce] text-[#0b4a26] focus:ring-[#0b4a26]"
                      />
                      <span>
                        I agree to Karar Matab&apos;s{' '}
                        <button
                          type="button"
                          onClick={onGoToPolicies}
                          className="font-bold text-[#0b4a26] hover:underline"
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

                <div className="pt-4 border-t border-[#e3ece5] flex flex-wrap items-center justify-between gap-2 text-xs text-[#404942]">
                  <span>Already registered with Karar Matab?</span>
                  <button
                    type="button"
                    onClick={onGoToLogin}
                    className="font-extrabold text-[#0b4a26] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Sign In Here</span>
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
