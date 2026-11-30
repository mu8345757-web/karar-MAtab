import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface FormInputProps {
  id: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'password';
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  required?: boolean;
  error?: string | null;
  helperText?: string;
  autoComplete?: string;
  disabled?: boolean;
}

export const FormInput: React.FC<FormInputProps> = ({
  id,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  error,
  helperText,
  autoComplete,
  disabled = false,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs font-bold text-[#101f16] flex items-center gap-1"
      >
        <span>{label}</span>
        {required ? (
          <span className="text-[#ba1a1a]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      <div className="relative">
        <input
          id={id}
          type={inputType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? errorId : undefined}
          className={`w-full px-3.5 py-2.5 rounded-lg bg-white text-sm text-[#101f16] placeholder:text-[#707971] border transition-colors focus:outline-none ${
            isPassword ? 'pr-10' : ''
          } ${
            error
              ? 'border-[#ba1a1a] focus:border-[#ba1a1a] focus:ring-2 focus:ring-[#ba1a1a]/15'
              : 'border-[#cbd5ce] focus:border-[#0b4a26] focus:ring-2 focus:ring-[#0b4a26]/15'
          } ${disabled ? 'bg-[#f4f7f5] text-[#707971] cursor-not-allowed' : ''}`}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#404942] hover:text-[#0b4a26] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4a26]"
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="text-xs font-semibold text-[#ba1a1a]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[11px] text-[#707971]">{helperText}</p>
      ) : null}
    </div>
  );
};
