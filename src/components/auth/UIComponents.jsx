import { Eye, EyeOff } from 'lucide-react';

export const FormInput = ({
  label,
  id,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  minLength,
  required = true,
  showTogglePassword,
  isPasswordVisible,
  onTogglePassword,
}) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-slate-300 lg:text-slate-700">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        name={name ?? id}
        type={showTogglePassword ? (isPasswordVisible ? 'text' : 'password') : type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        minLength={minLength}
        required={required}
        className="w-full rounded-xl border border-slate-800 bg-[#121827] px-4 py-3 text-sm text-white placeholder-slate-500 transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 lg:border-slate-200 lg:bg-slate-50 lg:text-slate-900"
      />
      {showTogglePassword && (
        <button
          type="button"
          onClick={onTogglePassword}
          aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-slate-200 lg:hover:text-slate-600"
        >
          {isPasswordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      )}
    </div>
  </div>
);

export const PrimaryButton = ({ children, loading, type = 'submit', className = '' }) => (
  <button
    type={type}
    disabled={loading}
    className={`flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition-all duration-200 hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 ${className}`}
  >
    {loading ? (
      <span
        role="status"
        aria-label="Loading"
        className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white"
      />
    ) : (
      children
    )}
  </button>
);