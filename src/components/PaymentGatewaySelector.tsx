import React from 'react';
import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Globe,
  Lock,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { InternationalCurrency, PaymentGatewayId } from '../types';
import {
  INTEGRATION_UNAVAILABLE_MESSAGE,
  type OptionalIntegrationsStatus,
  useOptionalIntegrations,
} from '../services/integrationsConfig';

export interface PaymentSelectionValue {
  gateway: PaymentGatewayId;
  referenceId: string;
  currency: 'PKR' | InternationalCurrency;
  convertedAmount?: number;
  cardHolder?: string;
  cardLast4?: string;
  walletNumber?: string;
}

interface PaymentGatewaySelectorProps {
  totalPkr: number;
  value: PaymentSelectionValue;
  onChange: (next: PaymentSelectionValue) => void;
  integrationsStatus?: OptionalIntegrationsStatus;
}

// Approximate reference exchange rates for live conversion preview
const CURRENCY_RATES: Record<InternationalCurrency, { rate: number; symbol: string; label: string }> = {
  USD: { rate: 278, symbol: '$', label: 'US Dollar (USD)' },
  GBP: { rate: 352, symbol: '£', label: 'British Pound (GBP)' },
  EUR: { rate: 300, symbol: '€', label: 'Euro (EUR)' },
  AED: { rate: 75.7, symbol: 'AED ', label: 'UAE Dirham (AED)' },
  SAR: { rate: 74.1, symbol: 'SAR ', label: 'Saudi Riyal (SAR)' },
};

export const PAYMENT_GATEWAY_LABELS: Record<PaymentGatewayId, string> = {
  cod: 'Cash on Delivery (COD)',
  bank_transfer: 'Direct Bank Transfer (Meezan Bank)',
  card: 'Credit / Debit Card (Visa / Mastercard)',
  paypal: 'PayPal',
  stripe: 'Stripe Global Checkout',
  jazzcash: 'JazzCash Mobile Account',
  easypaisa: 'Easypaisa Mobile Account',
  international: 'International Payment (SWIFT / Wise)',
};

const GATEWAYS: {
  id: PaymentGatewayId;
  title: string;
  subtitle: string;
  badge?: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'cod',
    title: 'Cash on Delivery (COD)',
    subtitle: 'Pay in cash when parcel arrives',
    badge: 'Popular',
    icon: <Banknote className="w-4 h-4" />,
  },
  {
    id: 'bank_transfer',
    title: 'Bank Transfer',
    subtitle: 'Meezan Bank · IBAN transfer',
    icon: <Building2 className="w-4 h-4" />,
  },
  {
    id: 'card',
    title: 'Credit / Debit Cards',
    subtitle: 'Visa, Mastercard & UnionPay',
    icon: <CreditCard className="w-4 h-4" />,
  },
  {
    id: 'jazzcash',
    title: 'JazzCash',
    subtitle: 'Instant PKR mobile wallet',
    icon: <Smartphone className="w-4 h-4" />,
  },
  {
    id: 'easypaisa',
    title: 'Easypaisa',
    subtitle: 'Instant PKR mobile wallet',
    icon: <Smartphone className="w-4 h-4" />,
  },
  {
    id: 'paypal',
    title: 'PayPal',
    subtitle: 'Fast international USD payment',
    badge: 'Global',
    icon: <Globe className="w-4 h-4" />,
  },
  {
    id: 'stripe',
    title: 'Stripe',
    subtitle: 'Cards, Apple Pay & Google Pay',
    badge: 'Global',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
  {
    id: 'international',
    title: 'International Payments',
    subtitle: 'SWIFT / Wise (USD, GBP, EUR, AED, SAR)',
    badge: 'Global',
    icon: <Globe className="w-4 h-4" />,
  },
];

export function convertPkr(
  amountPkr: number,
  currency: 'PKR' | InternationalCurrency
): number {
  if (currency === 'PKR') return amountPkr;
  const info = CURRENCY_RATES[currency];
  return Number((amountPkr / info.rate).toFixed(2));
}

export const PaymentGatewaySelector: React.FC<PaymentGatewaySelectorProps> = ({
  totalPkr,
  value,
  onChange,
  integrationsStatus,
}) => {
  const { status: fetchedStatus } = useOptionalIntegrations();
  const activeIntegrations = integrationsStatus ?? fetchedStatus;

  const isGatewayDisabled = (gateway: PaymentGatewayId): boolean => {
    if (gateway === 'stripe') return !activeIntegrations.stripe;
    if (gateway === 'paypal') return !activeIntegrations.paypal;
    return false;
  };

  const selectGateway = (gateway: PaymentGatewayId) => {
    if (isGatewayDisabled(gateway)) return;
    const nextCurrency: 'PKR' | InternationalCurrency =
      gateway === 'paypal'
        ? 'USD'
        : gateway === 'stripe' || gateway === 'international'
        ? value.currency === 'PKR'
          ? 'USD'
          : value.currency
        : 'PKR';

    onChange({
      gateway,
      referenceId: '',
      currency: nextCurrency,
      convertedAmount:
        nextCurrency === 'PKR' ? undefined : convertPkr(totalPkr, nextCurrency),
      cardHolder: value.cardHolder || '',
      cardLast4: '',
      walletNumber: value.walletNumber || '',
    });
  };

  const handleCurrencyChange = (currency: InternationalCurrency) => {
    onChange({
      ...value,
      currency,
      convertedAmount: convertPkr(totalPkr, currency),
    });
  };

  const activeCurrencyInfo =
    value.currency !== 'PKR' ? CURRENCY_RATES[value.currency] : null;
  const displayConverted = convertPkr(totalPkr, value.currency);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#101f16]">
          Select Payment Method
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#054223]">
          <Lock className="w-3 h-3" />
          <span>Encrypted &amp; Safe</span>
        </span>
      </div>

      {/* Gateway Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {GATEWAYS.map((gw) => {
          const disabled = isGatewayDisabled(gw.id);
          const isSelected = !disabled && value.gateway === gw.id;
          return (
            <button
              key={gw.id}
              type="button"
              disabled={disabled}
              onClick={() => selectGateway(gw.id)}
              aria-pressed={isSelected}
              aria-disabled={disabled}
              className={`text-left p-2.5 rounded-xl border transition-all flex items-start gap-2.5 ${
                disabled
                  ? 'border-[#e2e8e4] bg-[#f7f9f8] opacity-65 cursor-not-allowed'
                  : isSelected
                  ? 'border-[#054223] bg-[#eaf6ef] shadow-xs ring-1 ring-[#054223]/20'
                  : 'border-[#dce6de] bg-white hover:border-[#96c4a4]'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  disabled
                    ? 'bg-[#e5eae7] text-[#6d7a72]'
                    : isSelected
                    ? 'bg-[#054223] text-[#f6c431]'
                    : 'bg-[#f4faf6] text-[#054223]'
                }`}
              >
                {gw.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-[#101f16] truncate">
                    {gw.title}
                  </span>
                  {disabled ? (
                    <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 shrink-0">
                      Unavailable
                    </span>
                  ) : isSelected ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#054223] shrink-0" />
                  ) : gw.badge ? (
                    <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#fef3c7] text-[#92400e] shrink-0">
                      {gw.badge}
                    </span>
                  ) : null}
                </span>
                <span className="block text-[10px] text-[#55665c] leading-snug mt-0.5">
                  {disabled ? INTEGRATION_UNAVAILABLE_MESSAGE : gw.subtitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Gateway-Specific Instructions & Fields */}
      <div className="rounded-xl border border-[#cde6d4] bg-[#f4faf6] p-3.5 text-[11px] text-[#101f16] flex flex-col gap-2.5">
        {value.gateway === 'cod' ? (
          <p className="text-[#404942]">
            Pay <strong>Rs. {totalPkr.toLocaleString()}</strong> in cash directly to the courier rider when your sealed Karar Matab parcel arrives.
          </p>
        ) : null}

        {value.gateway === 'bank_transfer' ? (
          <>
            <div>
              <p className="font-extrabold text-[#054223]">
                Meezan Bank Ltd — Karar Matab Dawakhana
              </p>
              <p className="text-[#404942] mt-0.5 tabular-nums">
                Account: <strong>0214-0105911821</strong> · IBAN:{' '}
                <strong>PK18MEZN0002140105911821</strong>
              </p>
            </div>
            <input
              type="text"
              value={value.referenceId}
              onChange={(e) => onChange({ ...value, referenceId: e.target.value })}
              placeholder="Transaction ID / Bank Reference (optional)"
              className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
            />
          </>
        ) : null}

        {value.gateway === 'jazzcash' || value.gateway === 'easypaisa' ? (
          <>
            <div>
              <p className="font-extrabold text-[#054223]">
                {value.gateway === 'jazzcash' ? 'JazzCash' : 'Easypaisa'}: 0305-8886882
              </p>
              <p className="text-[#404942] mt-0.5">
                Title: <strong>Karar Matab Dawakhana</strong> — Send{' '}
                <strong>Rs. {totalPkr.toLocaleString()}</strong> and enter your mobile number &amp; TID below.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="tel"
                value={value.walletNumber || ''}
                onChange={(e) =>
                  onChange({ ...value, walletNumber: e.target.value })
                }
                placeholder="Your Mobile # (03XX-XXXXXXX)"
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
              />
              <input
                type="text"
                value={value.referenceId}
                onChange={(e) =>
                  onChange({ ...value, referenceId: e.target.value })
                }
                placeholder="TID / Reference ID (optional)"
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
              />
            </div>
          </>
        ) : null}

        {value.gateway === 'card' ? (
          <>
            <p className="font-extrabold text-[#054223]">
              Credit / Debit Card (Visa, Mastercard, UnionPay)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={value.cardHolder || ''}
                onChange={(e) =>
                  onChange({ ...value, cardHolder: e.target.value })
                }
                placeholder="Name on Card"
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={value.cardLast4 || ''}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                  onChange({
                    ...value,
                    cardLast4: digits,
                    referenceId: digits ? `CARD-****${digits}` : '',
                  });
                }}
                placeholder="Card Last 4 Digits (e.g. 4242)"
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
              />
            </div>
            <p className="text-[10px] text-[#55665c] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#054223] shrink-0" />
              <span>
                For security, full card numbers and CVV are never stored. Our team sends a secure payment link upon confirmation.
              </span>
            </p>
          </>
        ) : null}

        {value.gateway === 'paypal' ? (
          !activeIntegrations.paypal ? (
            <p className="text-[#526558] font-bold">
              {INTEGRATION_UNAVAILABLE_MESSAGE}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-extrabold text-[#054223]">
                  PayPal Express (USD)
                </p>
                <span className="px-2 py-0.5 rounded bg-[#054223] text-[#f6c431] font-extrabold tabular-nums">
                  ≈ ${displayConverted.toFixed(2)} USD
                </span>
              </div>
              <p className="text-[#404942]">
                PayPal Account: <strong>payments@kararmatab.com</strong> — Transfer in USD or enter your PayPal Transaction ID below.
              </p>
              <input
                type="text"
                value={value.referenceId}
                onChange={(e) => onChange({ ...value, referenceId: e.target.value })}
                placeholder="PayPal Transaction ID / Payer Email (optional)"
                className="w-full px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
              />
            </>
          )
        ) : null}

        {value.gateway === 'stripe' ? (
          !activeIntegrations.stripe ? (
            <p className="text-[#526558] font-bold">
              {INTEGRATION_UNAVAILABLE_MESSAGE}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-extrabold text-[#054223]">
                  Stripe Global Checkout
                </p>
                {activeCurrencyInfo ? (
                  <span className="px-2 py-0.5 rounded bg-[#054223] text-[#f6c431] font-extrabold tabular-nums">
                    ≈ {activeCurrencyInfo.symbol}
                    {displayConverted.toFixed(2)}
                  </span>
                ) : null}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={value.currency === 'PKR' ? 'USD' : value.currency}
                  onChange={(e) =>
                    handleCurrencyChange(e.target.value as InternationalCurrency)
                  }
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
                >
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
                <input
                  type="text"
                  value={value.referenceId}
                  onChange={(e) =>
                    onChange({ ...value, referenceId: e.target.value })
                  }
                  placeholder="Stripe Payment Ref (optional)"
                  className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
                />
              </div>
              <p className="text-[10px] text-[#55665c]">
                Supports international Visa/Mastercard, Apple Pay &amp; Google Pay. A secure Stripe invoice link is dispatched with your order confirmation.
              </p>
            </>
          )
        ) : null}

        {value.gateway === 'international' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-extrabold text-[#054223]">
                International Payment (SWIFT / Wise)
              </p>
              {activeCurrencyInfo ? (
                <span className="px-2 py-0.5 rounded bg-[#054223] text-[#f6c431] font-extrabold tabular-nums">
                  ≈ {activeCurrencyInfo.symbol}
                  {displayConverted.toFixed(2)}
                </span>
              ) : null}
            </div>
            <p className="text-[#404942]">
              SWIFT: <strong>MEZNPKKA</strong> · IBAN:{' '}
              <strong>PK18MEZN0002140105911821</strong>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={value.currency === 'PKR' ? 'USD' : value.currency}
                onChange={(e) =>
                  handleCurrencyChange(e.target.value as InternationalCurrency)
                }
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
              >
                {(Object.keys(CURRENCY_RATES) as InternationalCurrency[]).map(
                  (code) => (
                    <option key={code} value={code}>
                      {CURRENCY_RATES[code].label}
                    </option>
                  )
                )}
              </select>
              <input
                type="text"
                value={value.referenceId}
                onChange={(e) =>
                  onChange({ ...value, referenceId: e.target.value })
                }
                placeholder="SWIFT / Wise Transfer Ref (optional)"
                className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
              />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};
