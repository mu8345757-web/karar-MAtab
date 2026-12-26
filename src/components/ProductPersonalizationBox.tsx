import React, { useMemo, useState } from 'react';
import { Palette, Upload } from 'lucide-react';
import {
  formatCurrencyAmount,
  validatePersonalizationSubmission,
  type CurrencyRateConfig,
  type SupportedCurrency,
} from '../services/advanced2026Math';
import { loadPersonalizationFields } from '../services/advanced2026Service';

interface ProductPersonalizationBoxProps {
  productId: string;
  currency: SupportedCurrency;
  rates: CurrencyRateConfig[];
  onChange?: (summary: { values: Record<string, string>; surchargePkr: number; valid: boolean }) => void;
}

export const ProductPersonalizationBox: React.FC<ProductPersonalizationBoxProps> = ({
  productId,
  currency,
  rates,
  onChange,
}) => {
  const fields = useMemo(() => loadPersonalizationFields(productId), [productId]);
  const [values, setValues] = useState<Record<string, string>>({});

  const check = useMemo(
    () => validatePersonalizationSubmission(fields, values),
    [fields, values]
  );

  if (fields.length === 0) return null;

  const updateValue = (id: string, val: string) => {
    const next = { ...values, [id]: val };
    setValues(next);
    const res = validatePersonalizationSubmission(fields, next);
    onChange?.({ values: next, surchargePkr: res.totalSurchargePkr, valid: res.valid });
  };

  const handleImage = (id: string, file?: File) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updateValue(id, String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const previewText = fields
    .filter((f) => f.fieldType === 'text' || f.fieldType === 'textarea')
    .map((f) => values[f.id])
    .filter(Boolean)
    .join(' • ');

  return (
    <div className="rounded-2xl border border-[#cce5d6] bg-[#f8fcfa] p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-extrabold text-[#054223] flex items-center gap-1.5">
          <Palette className="w-4 h-4" />
          Personalize Your Order (Optional)
        </h4>
        {check.totalSurchargePkr > 0 ? (
          <span className="text-[11px] font-extrabold text-[#054223] bg-[#f6c431]/40 px-2 py-0.5 rounded-full">
            +{formatCurrencyAmount(check.totalSurchargePkr, currency, rates)}
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {fields.map((field) => {
          const val = values[field.id] ?? '';
          return (
            <label key={field.id} className="flex flex-col gap-1">
              <span className="font-bold text-[#1f3c2c]">
                {field.label}
                {field.required ? ' *' : ''}
                {field.extraChargePkr > 0 ? (
                  <span className="text-[10px] text-[#526558] font-medium ml-1">
                    (+{formatCurrencyAmount(field.extraChargePkr, currency, rates)})
                  </span>
                ) : null}
              </span>
              {field.fieldType === 'text' ? (
                <div>
                  <input
                    value={val}
                    maxLength={field.maxLength}
                    onChange={(e) => updateValue(field.id, e.target.value)}
                    placeholder={`Max ${field.maxLength} chars`}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#cbe5d5] bg-white"
                  />
                  <span className="text-[10px] text-[#526558]">
                    {val.length}/{field.maxLength}
                  </span>
                </div>
              ) : field.fieldType === 'textarea' ? (
                <textarea
                  rows={2}
                  value={val}
                  maxLength={field.maxLength}
                  onChange={(e) => updateValue(field.id, e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#cbe5d5] bg-white"
                />
              ) : field.fieldType === 'color' || field.fieldType === 'size' || field.fieldType === 'select' ? (
                <select
                  value={val}
                  onChange={(e) => updateValue(field.id, e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#cbe5d5] bg-white font-semibold"
                >
                  <option value="">Select {field.label}</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-[#054223] bg-white cursor-pointer text-[11px] font-bold text-[#054223]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{val ? 'Image attached' : 'Upload PNG/JPG (≤2MB)'}</span>
                  <input type="file" className="hidden" accept=".png,.jpg,.jpeg,.webp" onChange={(e) => handleImage(field.id, e.target.files?.[0])} />
                </label>
              )}
            </label>
          );
        })}
      </div>

      {previewText ? (
        <div className="px-3 py-2 rounded-xl bg-[#054223] text-[#f6c431] text-xs font-extrabold text-center tracking-wide">
          Live Label Preview: “{previewText}”
        </div>
      ) : null}

      {check.errors.length > 0 ? (
        <div className="text-[11px] text-rose-600 font-semibold">{check.errors[0]}</div>
      ) : null}
    </div>
  );
};
